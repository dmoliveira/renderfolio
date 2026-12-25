"""Launch one isolated attempt per selected (prompt, model), retaining private logs."""

import concurrent.futures
import datetime
import hashlib
import json
import os
import pathlib
import shutil
import signal
import subprocess
import sys
import time

P = pathlib.Path
ROOT = P(__file__).resolve().parents[1]
ITERATION = int(os.getenv("RENDERFOLIO_ITERATION", "1"))
if ITERATION < 1:
    raise ValueError("Iteration must be positive")
PRIVATE = P.home() / ".cache" / "renderfolio" / f"v{ITERATION}"
models = {
    "luna": "gpt-6-luna",
    "terra": "gpt-6.1-terra",
    "sol": "gpt-6.2-sol",
    "astra": "gpt-6.3-astra",
    "grok": "grok-4.7",
    "helium": "gemini-helium-xhigh",
    "hydrogen": "gemini-4-hydrogen-xhigh",
}


TASKS = {
    item["id"]: item for item in json.loads((ROOT / "prompts/index.json").read_text())
}


def instructions(num):
    rules = TASKS[num]["rules"]
    return "\n".join((ROOT / "prompts" / (x + ".md")).read_text() for x in [num, rules])


def run(key, num):
    model = models[key]
    assert num.isdigit()
    folder = PRIVATE / num / key
    if (
        ROOT / "public/runs" / num / key / f"{ITERATION:02d}" / "metadata.json"
    ).exists():
        print("Already archived", num, key, ITERATION, flush=True)
        return
    if folder.exists():
        return
    work = folder / "work"
    work.mkdir(parents=True)
    shutil.copy(ROOT / "public/three.js", work)
    prompt = instructions(num)
    task = TASKS[num]
    limit = {"game": 300, "art": 300, "sprites": 600}.get(task["rules"])
    if "asset" in task:
        asset = ROOT / "public" / task["asset"]
        if hashlib.sha256(asset.read_bytes()).hexdigest() != task["assetHash"]:
            raise ValueError("Asset digest mismatch")
        shutil.copy(asset, work / asset.name)
    (folder / "prompt.txt").write_text(prompt)
    if model.startswith("gpt"):
        cmd = [
            "codex",
            "exec",
            "--ephemeral",
            "--skip-git-repo-check",
            "--json",
            "-s",
            "workspace-write",
            "-m",
            model,
            "-c",
            'model_reasoning_effort="xhigh"',
        ]
    elif model.startswith("gemini"):
        cmd = [
            "agy",
            "--sandbox",
            "--mode",
            "auto",
            "--settings",
            json.dumps(
                {
                    "permissions": {
                        "allow": [
                            "command(ls -la)",
                            "command(ls)",
                            "command(ls -l)",
                            "command(pwd)",
                        ]
                    }
                }
            ),
            "--model",
            model,
            "--effort",
            "xhigh",
            "--output-format",
            "stream-json",
            "-p",
        ]
    else:
        cmd = [
            "grok",
            "--model",
            model,
            "--reasoning-effort",
            "xhigh",
            "--no-memory",
            "--no-subagents",
            "--disable-web-search",
            "--tools",
            "Read,Write,Edit",
            "--permission-mode",
            "acceptEdits",
            "--allow",
            "Write(index.html)",
            "--allow",
            "Edit(index.html)",
            "--output-format",
            "stream-json",
            "-p",
        ]
    if limit and model.startswith("gpt"):
        cmd.remove("--ephemeral")
        if "asset" in task:
            cmd.extend(["--image", asset.name, "--"])
    start = time.monotonic()
    meta = {
        "model": model,
        "effort": "xhigh",
        "prompt": num,
        "started": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "promptHash": hashlib.sha256(prompt.encode()).hexdigest(),
    }
    print("start", num, key, flush=True)
    with (folder / "events").open("w") as out, (folder / "errors").open("w") as err:
        process = subprocess.Popen(
            cmd + [prompt],
            cwd=work,
            stdout=out,
            stderr=err,
            stdin=subprocess.DEVNULL,
            start_new_session=True,
        )
        try:
            process.wait(timeout=limit)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            meta["interruption"] = (
                "Ten-minute limit" if limit == 600 else "Five-minute limit"
            )
        if limit:
            meta["limitSeconds"] = limit
        if "asset" in task:
            meta["assetHash"] = task["assetHash"]
    meta.update(seconds=round(time.monotonic() - start, 2), exit=process.returncode)
    (folder / "record.json").write_text(json.dumps(meta))
    print("done", num, key, meta["seconds"], process.returncode, flush=True)


if __name__ == "__main__":
    os.umask(0o077)
    with concurrent.futures.ThreadPoolExecutor(max_workers=9) as pool:
        keys = models if sys.argv[1] == "all" else sys.argv[1].split(",")
        jobs = [pool.submit(run, key, num) for num in sys.argv[2:] for key in keys]
        for job in jobs:
            job.result()

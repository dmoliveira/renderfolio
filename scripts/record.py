"""Launch one isolated attempt per selected (prompt, model), retaining private logs."""

import concurrent.futures
import datetime
import hashlib
import json
import os
import pathlib
import shutil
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


def run(key):
    model = models[key]
    for num in sys.argv[2:]:
        assert num.isdigit()
        folder = PRIVATE / num / key
        if (
            ROOT / "public/runs" / num / key / f"{ITERATION:02d}" / "metadata.json"
        ).exists():
            print("Already archived", num, key, ITERATION, flush=True)
            continue
        if folder.exists():
            continue
        work = folder / "work"
        work.mkdir(parents=True)
        shutil.copy(ROOT / "public/three.js", work)
        prompt = "\n".join(
            (ROOT / "prompts" / (x + ".md")).read_text() for x in [num, "common"]
        )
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
            result = subprocess.run(
                cmd + [prompt],
                check=False,
                cwd=work,
                stdout=out,
                stderr=err,
                stdin=subprocess.DEVNULL,
            )
        meta.update(seconds=round(time.monotonic() - start, 2), exit=result.returncode)
        (folder / "record.json").write_text(json.dumps(meta))
        print("done", num, key, meta["seconds"], result.returncode, flush=True)
        if result.returncode or not (work / "index.html").is_file():
            break


if __name__ == "__main__":
    os.umask(0o077)
    with concurrent.futures.ThreadPoolExecutor(max_workers=7) as pool:
        list(pool.map(run, models if sys.argv[1] == "all" else sys.argv[1].split(",")))

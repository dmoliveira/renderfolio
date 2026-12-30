"""Launch one isolated attempt per selected (prompt, model), retaining private logs."""

import argparse
import concurrent.futures
import datetime
import hashlib
import json
import math
import os
import pathlib
import re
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
FREE_RESERVE = float(os.environ.get("RENDERFOLIO_RESERVE_GIB", "3"))
if not math.isfinite(FREE_RESERVE) or FREE_RESERVE < 0:
    raise ValueError("Invalid free disk reserve")
start_reserve = os.environ.get("RENDERFOLIO_START_RESERVE_GIB")
START_RESERVE = float(start_reserve) if start_reserve is not None else None
if START_RESERVE is not None and (
    not math.isfinite(START_RESERVE) or START_RESERVE < FREE_RESERVE
):
    raise ValueError("Start disk reserve must be finite and at least the stop reserve")
models = {
    "luna": "gpt-6-luna",
    "terra": "gpt-6.1-terra",
    "sol": "gpt-6.2-sol",
    "astra": "gpt-6.3-astra",
    "grok": "grok-4.7",
    "helium": "gemini-helium-xhigh",
    "hydrogen": "gemini-4-hydrogen-xhigh",
}


ENGINE_HASH = json.loads((ROOT / "prompts/engine.json").read_text())["files"][
    "three.js"
]
TASKS = {
    item["id"]: item for item in json.loads((ROOT / "prompts/index.json").read_text())
}


def instructions(num, extended_window=False):
    rules = TASKS[num]["rules"]
    if extended_window:
        if rules != "benchmark":
            raise ValueError("Extended window requires benchmark rules")
        rules = "benchmark-10m"
    return "\n".join((ROOT / "prompts" / (x + ".md")).read_text() for x in [num, rules])


def copy_input(file, work):
    # Share copy-on-write storage when the filesystem supports it.
    if (
        sys.platform != "darwin"
        or subprocess.run(
            ["cp", "-c", file, work], capture_output=True, check=False
        ).returncode
    ):
        shutil.copy(file, work / file.name)


def timing_fields(started, finished, monotonic_seconds):
    """Retain both clocks so suspension and wall-clock corrections are visible."""
    result = {"seconds": round(monotonic_seconds, 2)}
    wall = (finished - started).total_seconds()
    if wall >= 0:
        result["wallSeconds"] = round(wall, 2)
    else:
        result["wallClockAdjusted"] = True
    return result


def comparable_timing(data):
    """Exclude known unreliable timings while retaining older unknown records."""
    if data.get("interruption") in ("Low disk space", "Disk pressure") or data.get("reason") in (
        "interrupted: low disk space", "interrupted: disk pressure"
    ):
        return False
    if data.get("timingComparable") is False or data.get("wallClockAdjusted"):
        return False
    wall = data.get("wallSeconds")
    elapsed = data.get("seconds")
    return wall is None or (elapsed is not None and abs(wall - elapsed) <= 5)


def disk_reserve_available(minimum=None):
    """Check the volume used for an attempt's working files and logs."""
    reserve = FREE_RESERVE if minimum is None else max(FREE_RESERVE, minimum)
    try:
        return shutil.disk_usage(PRIVATE.parent).free >= reserve * 1024**3
    except OSError:
        return False


def stop_process_group(process, first_signal):
    """Stop only the process group created for this attempt."""
    try:
        os.killpg(process.pid, first_signal)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=2)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        process.wait()


def sample_host_load(meta):
    """Retain the highest observed load, including the launch sample."""
    try:
        load = os.getloadavg()[0]
    except (AttributeError, OSError):
        return
    if not math.isfinite(load) or load < 0:
        return
    highest = max(meta.get("hostLoad1Max", meta.get("hostLoad1", 0)), round(load, 2))
    meta["hostLoad1Max"] = highest
    cores = meta.get("hostCores")
    if cores and highest > 3 * cores:
        meta["timingComparable"] = False
        meta["timingNote"] = (
            f"Highest sampled one-minute host load was {highest:.2f} on {cores} "
            "logical CPUs. Elapsed time is excluded from matched summaries."
        )


def wait_for_attempt(process, limit, meta=None):
    """Respect the time limit and stop an active attempt if disk is low."""
    deadline = time.monotonic() + limit if limit is not None else None
    next_sample = 0
    while process.poll() is None:
        now = time.monotonic()
        if meta is not None and now >= next_sample:
            sample_host_load(meta)
            next_sample = now + 5
        remaining = None if deadline is None else deadline - now
        if remaining is not None and remaining <= 0:
            stop_process_group(process, signal.SIGKILL)
            return "Ten-minute limit" if limit == 600 else "Five-minute limit"
        if not disk_reserve_available():
            stop_process_group(process, signal.SIGTERM)
            return "Low disk space"
        timeout = 0.5 if remaining is None else min(0.5, remaining)
        try:
            process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            continue
        return None
    return None


def mark_disk_interrupted(folder):
    """Keep an incomplete attempt private and eligible for an explicit retry."""
    source = folder / "work/index.html"
    digest = None
    if not source.is_symlink() and source.is_file() and source.stat().st_size:
        checksum = hashlib.sha256()
        with source.open("rb") as stream:
            for block in iter(lambda: stream.read(1024 * 1024), b""):
                checksum.update(block)
        digest = checksum.hexdigest()
    tmp = folder / "held.tmp"
    tmp.write_text(
        json.dumps({"reason": "interrupted: low disk space", "sha256": digest})
    )
    tmp.replace(folder / "held.json")


def published(num, key):
    submission = ROOT / "public/runs" / num / key / f"{ITERATION:02d}"
    return (submission / "metadata.json").exists()


def run(
    key,
    num,
    live_usage=False,
    workers=None,
    allow_busy_host=False,
    extended_window=False,
):
    model = models[key]
    assert num.isdigit()
    folder = PRIVATE / num / key
    if published(num, key):
        print("Already archived", num, key, ITERATION, flush=True)
        return
    if folder.exists():
        return
    vendor = ROOT / "public/three.js"
    if hashlib.sha256(vendor.read_bytes()).hexdigest() != ENGINE_HASH:
        raise ValueError(
            "Runtime digest mismatch. Rebuild with node scripts/vendor.mjs"
        )
    task = TASKS[num]
    if "asset" in task:
        asset = ROOT / "public" / task["asset"]
        if hashlib.sha256(asset.read_bytes()).hexdigest() != task["assetHash"]:
            raise ValueError("Asset digest mismatch")
    work = folder / "work"
    work.mkdir(parents=True)
    copy_input(vendor, work)
    prompt = instructions(num, extended_window)
    limit = {
        "game": 300,
        "art": 300,
        "sprites": 600,
        "benchmark": 300,
        "grand": 600,
    }.get(task["rules"])
    if extended_window:
        limit = 600
    if "asset" in task:
        copy_input(asset, work)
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
        if task["rules"] in ("grand", "benchmark"):
            cmd.extend(
                ["--no-subagents", "--no-read-memories", "--web-search", "disabled"]
            )
        else:
            cmd.remove("--ephemeral")
        if "asset" in task and asset.suffix == ".png":
            cmd.extend(["--image", asset.name, "--"])
    capture = (
        live_usage
        and model.startswith("gpt")
        and task["rules"] in ("grand", "benchmark")
    )
    if capture:
        cmd = [sys.executable, str(ROOT / "scripts/codex_stream.py"), model]
        if "asset" in task and asset.suffix == ".png":
            cmd.append(asset.name)
    started_wall = datetime.datetime.now(datetime.timezone.utc)
    start = time.monotonic()
    meta = {
        "model": model,
        "effort": "xhigh",
        "prompt": num,
        "started": started_wall.isoformat(),
        "promptHash": hashlib.sha256(prompt.encode()).hexdigest(),
        "engineHash": ENGINE_HASH,
    }
    meta.update(host_context(workers, allow_busy_host))
    if START_RESERVE is not None:
        meta.update(diskStartReserveGiB=START_RESERVE, diskStopReserveGiB=FREE_RESERVE)
    if extended_window:
        meta.update(
            protocol="benchmark-10m-v1",
            variant="10-minute matched run",
            promptText=prompt,
        )
    if capture:
        meta["capture"] = "Codex CLI stream"
    (folder / "started.json").write_text(json.dumps(meta))
    print("start", num, key, flush=True)
    with (folder / "events").open("w") as out, (folder / "errors").open("w") as err:
        process = subprocess.Popen(
            cmd if capture else cmd + [prompt],
            cwd=work,
            env=(
                {**os.environ, "RENDERFOLIO_MONOTONIC_START": str(start)}
                if capture
                else None
            ),
            stdout=out,
            stderr=err,
            stdin=subprocess.DEVNULL,
            start_new_session=True,
        )
        interruption = wait_for_attempt(process, limit, meta)
        if interruption:
            meta["interruption"] = interruption
        if limit:
            meta["limitSeconds"] = limit
        if "asset" in task:
            meta["assetHash"] = task["assetHash"]
    meta.update(
        timing_fields(
            started_wall,
            datetime.datetime.now(datetime.timezone.utc),
            time.monotonic() - start,
        ),
        exit=process.returncode,
    )
    if meta.get("interruption") == "Low disk space":
        meta["timingComparable"] = False
        meta.setdefault("timingNote", "Recording ended early at the free-space reserve.")
    tmp = folder / "record.tmp"
    tmp.write_text(json.dumps(meta))
    tmp.replace(folder / "record.json")
    if meta.get("interruption") == "Low disk space":
        mark_disk_interrupted(folder)
    print("done", num, key, meta["seconds"], process.returncode, flush=True)


def account_limit(folder):
    """Recognize a failed or timed-out stream that reported an account limit."""
    path = folder / "events"
    if not path.is_file():
        return False
    terms = (
        "usage limit",
        "quota reached",
        "rate limit",
        "too many requests",
        "out of credits",
        "sign in again",
        "403 forbidden",
        "401 unauthorized",
    )
    for line in path.read_text(errors="replace").splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            message = line.lower()
        else:
            if not isinstance(event, dict) or event.get("type") not in (
                "error",
                "turn.failed",
            ):
                continue
            message = str(event.get("message", "")).lower()
        if any(term in message for term in terms) or re.search(r"\b429\b", message):
            return True
    return False


def host_context(workers, allow_busy_host):
    """Record local scheduling conditions for comparison alongside the run."""
    data = {}
    if workers is not None:
        data["workerLimit"] = workers
    cores = os.cpu_count()
    if cores:
        data["hostCores"] = cores
    try:
        data["hostLoad1"] = round(os.getloadavg()[0], 2)
    except (AttributeError, OSError):
        pass
    if allow_busy_host:
        data["hostLoadOverride"] = True
    return data


def host_overloaded():
    """Avoid starting timed attempts on a severely saturated local host."""
    try:
        cores = os.cpu_count()
        return bool(cores and os.getloadavg()[0] > 3 * cores)
    except (AttributeError, OSError):
        return False


def launch_blocker(allow_busy_host=False):
    disk_ready = (
        disk_reserve_available()
        if START_RESERVE is None
        else disk_reserve_available(START_RESERVE)
    )
    if not disk_ready:
        return "disk"
    if not allow_busy_host and host_overloaded():
        return "load"
    return None


class StartWindow:
    """Sample the launch guards before starting the clock for a prompt."""

    def __init__(self, seconds):
        if not isinstance(seconds, int) or seconds < 1:
            raise ValueError("Start window must be a positive number of seconds")
        self.seconds = seconds
        self.interval = min(15, seconds)
        self.last = None

    def check(self):
        reason = launch_blocker()
        if reason:
            self.last = None
            return reason
        # A suspended host can skip time on one clock but not the other.
        now = time.monotonic(), time.time()
        if self.last is None or any(
            not 0 <= t - previous <= self.interval + 5
            for t, previous in zip(now, self.last)
        ):
            self.since = now[0]
        self.last = now
        return "stable" if now[0] - self.since < self.seconds else None

    def wait(self):
        """Keep the old attempt in place until its replacement can start."""
        waiting = None
        while reason := self.check():
            if waiting != reason:
                print(WAIT_MESSAGES[reason], flush=True)
                waiting = reason
            time.sleep(self.interval)


def add_start_window(options):
    def parse(text):
        try:
            return StartWindow(int(text))
        except ValueError:
            raise argparse.ArgumentTypeError("expected a positive number of seconds") from None

    options.add_argument(
        "--stable-start-seconds",
        type=parse,
        metavar="N",
        dest="start_window",
        help="Wait for N seconds of healthy disk and load samples before starting work",
    )


WAIT_MESSAGES = {
    "disk": "Waiting for disk space to recover",
    "load": "Waiting for host load to fall",
    "stable": "Waiting for sustained free space and host capacity",
}


def launch_groups(keys, numbers, group_by_prompt):
    """Yield units to admit to the pool after checking disk and host load."""
    for num in numbers:
        if group_by_prompt:
            yield [(key, num) for key in keys]
        else:
            for key in keys:
                yield [(key, num)]


def batch(
    keys,
    numbers,
    workers,
    live_usage=False,
    wait_for_load=False,
    allow_busy_host=False,
    extended_window=False,
    wait_for_disk=False,
    group_by_prompt=False,
    start_window=None,
):
    if not set(keys) <= models.keys() or not set(numbers) <= TASKS.keys():
        raise ValueError("Unknown model or prompt")
    if start_window is not None:
        wait_for_load = wait_for_disk = True
        print(
            f"Checking for {start_window.seconds}s of stable resources before launch",
            flush=True,
        )
    poll = start_window.interval if start_window else 30
    if wait_for_load and allow_busy_host:
        raise ValueError("Waiting for load and overriding the guard are incompatible")
    if extended_window and (
        ITERATION < 2 or any(TASKS[num]["rules"] != "benchmark" for num in numbers)
    ):
        raise ValueError(
            "Extended windows require a repeat iteration and benchmark rules"
        )
    interrupted = False
    error_streak = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        jobs = launch_groups(keys, numbers, group_by_prompt)
        pending = {}
        group = None
        waiting = None
        while True:
            while not interrupted and len(pending) < workers:
                if group is None:
                    group = next(jobs, None)
                if group is None:
                    break
                # Recheck after a wait in case another collector finished a run.
                group = [
                    (key, num)
                    for key, num in group
                    if not (PRIVATE / num / key).exists()
                    and not (group_by_prompt and published(num, key))
                ]
                if not group:
                    group = None
                    waiting = None
                    continue
                if len(group) > workers:
                    raise ValueError(
                        f"Prompt {group[0][1]} needs {len(group)} available workers"
                    )
                if len(pending) + len(group) > workers:
                    break
                reason = (
                    start_window.check()
                    if start_window
                    else launch_blocker(allow_busy_host)
                )
                if reason:
                    if reason == "disk" and not wait_for_disk:
                        print("Paused for disk space", flush=True)
                        interrupted = True
                        waiting = None
                    elif reason == "load" and not wait_for_load:
                        print("Paused for host load", flush=True)
                        interrupted = True
                        waiting = None
                    else:
                        if waiting != reason:
                            print(WAIT_MESSAGES[reason], flush=True)
                        waiting = reason
                    break
                if waiting:
                    print("Resources recovered; resuming", flush=True)
                waiting = None
                for key, num in group:
                    future = pool.submit(
                        run,
                        key,
                        num,
                        live_usage,
                        workers,
                        allow_busy_host,
                        extended_window,
                    )
                    pending[future] = (key, num)
                group = None
            if not pending:
                if waiting and not interrupted:
                    time.sleep(poll)
                    continue
                break
            done, _ = concurrent.futures.wait(
                pending,
                timeout=poll if waiting or start_window else None,
                return_when=concurrent.futures.FIRST_COMPLETED,
            )
            # Keep sampling while the pool is full so a healthy next group
            # need not wait another window. Recheck just before submission.
            if start_window and not waiting and not interrupted:
                start_window.check()
            for future in done:
                key, num = pending.pop(future)
                future.result()
                folder = PRIVATE / num / key
                if (folder / "record.json").exists():
                    record = json.loads((folder / "record.json").read_text())
                    if record.get("interruption") == "Low disk space":
                        print("Paused for disk space", num, key, flush=True)
                        interrupted = True
                    artifact = folder / "work/index.html"
                    missing = not artifact.is_file() or not artifact.stat().st_size
                    failed = record["exit"] > 0 or missing
                    error_streak = error_streak + 1 if failed else 0
                    if error_streak >= workers + 1:
                        print(
                            "Paused after repeated missing outputs or CLI errors",
                            flush=True,
                        )
                        interrupted = True
                    if (record["exit"] != 0 or missing) and account_limit(folder):
                        print("Paused for account limits", num, key, flush=True)
                        interrupted = True
    if interrupted:
        raise SystemExit(2)


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models")
    parser.add_argument("numbers", nargs="+")
    parser.add_argument("--workers", type=int, default=9)
    parser.add_argument(
        "--group-by-prompt",
        action="store_true",
        help="Wait for enough free workers to launch each prompt's missing models together",
    )
    parser.add_argument(
        "--live-usage",
        action="store_true",
        help="Read running usage via Codex CLI stdio for the expanded suite",
    )
    load_options = parser.add_mutually_exclusive_group()
    load_options.add_argument(
        "--wait-for-load",
        action="store_true",
        help="Wait for a busy host to recover before starting more timed attempts",
    )
    load_options.add_argument(
        "--allow-busy-host",
        action="store_true",
        help="Start despite host load and record the override in each attempt",
    )
    add_start_window(load_options)
    parser.add_argument(
        "--wait-for-disk",
        action="store_true",
        help="Wait for the launch disk reserve before starting more timed attempts",
    )
    parser.add_argument(
        "--extended-window",
        action="store_true",
        help="Use the matched ten-minute benchmark prompt in a repeat iteration",
    )
    args = parser.parse_args()
    PRIVATE.mkdir(parents=True, exist_ok=True)
    keys = list(models) if args.models == "all" else args.models.split(",")
    batch(
        list(dict.fromkeys(keys)),
        list(dict.fromkeys(args.numbers)),
        args.workers,
        args.live_usage,
        args.wait_for_load,
        args.allow_busy_host,
        args.extended_window,
        args.wait_for_disk,
        args.group_by_prompt,
        args.start_window,
    )

"""List headless browsers left in completed local Renderfolio attempts.

Run manually after recording. Read-only by design. A reparented process might
still be in use, so a match is a prompt to investigate, never a cleanup list.
"""

import os
from pathlib import Path
import re
import subprocess
import sys

from record import PRIVATE, TASKS, models


def finished_slot(cwd, root):
    """Recognize both the working directory and the archive made by retry.py."""
    try:
        parts = cwd.relative_to(root).parts
    except ValueError:
        return None
    match parts:
        case [version, task, model, "work"]:
            attempt = ""
        case [version, "attempts", task, model, number, "work"] if re.fullmatch(
            r"[0-9]{2}", number
        ):
            attempt = f" archived attempt {number}"
        case _:
            return None
    if (
        not re.fullmatch(r"v[1-9][0-9]*", version)
        or task not in TASKS
        or model not in models
        or not cwd.is_dir()
        or cwd.resolve() != cwd
    ):
        return None
    record = cwd.parent / "record.json"
    if not record.is_file() or record.is_symlink() or not record.stat().st_size:
        return None
    return f"{version}/{task}/{model}{attempt}"


def headless_pids(lines, uid):
    for line in lines:
        fields = line.split(None, 3)
        if len(fields) != 4:
            continue
        pid, parent, owner, name = fields
        if (
            parent == "1"
            and owner == str(uid)
            and pid.isdecimal()
            and int(pid) > 1
            and Path(name).name in {"chrome-headless-shell", "headless_shell"}
        ):
            yield int(pid)


def current_dir(pid):
    if sys.platform.startswith("linux"):
        return Path(os.readlink(f"/proc/{pid}/cwd"))
    result = subprocess.check_output(
        ["lsof", "-a", "-nP", "-p", str(pid), "-d", "cwd", "-Fn"],
        text=True, timeout=8, stderr=subprocess.DEVNULL,
    )
    paths = [line[1:] for line in result.splitlines() if line.startswith("n/")]
    if len(paths) != 1:
        raise OSError("Missing working directory")
    return Path(paths[0])


def audit(root):
    rows = subprocess.check_output(
        ["ps", "-A", "-o", "pid=,ppid=,uid=,comm="],
        text=True, timeout=10, stderr=subprocess.DEVNULL,
    )
    if not rows.strip():
        raise OSError("Empty process table")
    count = unknown = 0
    for pid in headless_pids(rows.splitlines(), os.getuid()):
        try:
            slot = finished_slot(current_dir(pid), root)
        except (OSError, subprocess.SubprocessError):
            # The process may have exited between ps and the directory read.
            unknown += 1
            continue
        if slot:
            count += 1
            print(f"Review PID {pid} in finished attempt {slot}")
    if count:
        print("Verify ownership, start time, children and active clients before acting.")
    if unknown:
        print(f"Could not check {unknown} working directories. Try again.", file=sys.stderr)
        return 2
    if not count:
        print("No reparented headless shells found in completed Renderfolio attempts.")
    return int(count > 0)


def main():
    if sys.platform != "darwin" and not sys.platform.startswith("linux"):
        print("Browser audit supports macOS and Linux.", file=sys.stderr)
        return 2
    try:
        return audit(PRIVATE.parent.resolve())
    except (OSError, subprocess.SubprocessError):
        print("Process inspection unavailable. No result.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())

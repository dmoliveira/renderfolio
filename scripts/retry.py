"""Archive a failed attempt before retrying its original prompt in a clean room."""

import argparse
import json
import os

from record import ITERATION, PRIVATE, ROOT, TASKS, batch, models


def archive(numbers, keys):
    for num in numbers:
        for key in keys:
            if num not in TASKS or key not in models:
                raise ValueError("Unknown model or prompt")
            folder = PRIVATE / num / key
            published = ROOT / "public/runs" / num / key / f"{ITERATION:02d}"
            if published.exists() or not (folder / "record.json").exists():
                continue
            record = json.loads((folder / "record.json").read_text())
            if (
                not (folder / "held.json").exists()
                and record.get("interruption") != "Low disk space"
                and not (folder / "work/index.html").is_symlink()
                and (folder / "work/index.html").is_file()
                and (folder / "work/index.html").stat().st_size
            ):
                continue
            previous = PRIVATE / "attempts" / num / key
            previous.mkdir(parents=True, exist_ok=True)
            dest = previous / f"{len(list(previous.iterdir())) + 1:02d}"
            if dest.exists():
                raise ValueError("Duplicate attempt")
            folder.rename(dest)
            print("archived", num, key, dest.name, flush=True)
            yield num


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("numbers", nargs="+")
    parser.add_argument("--models", default="luna,terra,sol,astra")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--live-usage", action="store_true")
    parser.add_argument("--extended-window", action="store_true")
    parser.add_argument("--allow-busy-host", action="store_true")
    args = parser.parse_args()
    keys = args.models.split(",")
    if not set(args.numbers) <= TASKS.keys() or not set(keys) <= models.keys():
        parser.error("Unknown prompt or model")
    # Only retry the specific failed pair. A request for one pair must never
    # schedule previously unattempted neighbors on the same prompt.
    for key in keys:
        for num in args.numbers:
            record = PRIVATE / num / key / "record.json"
            if record.exists():
                protocol = json.loads(record.read_text()).get("protocol")
                if (protocol == "benchmark-10m-v1") != args.extended_window:
                    parser.error("Retry must use the original attempt's protocol")
        ids = list(archive(args.numbers, [key]))
        if ids:
            batch(
                [key],
                ids,
                args.workers,
                args.live_usage,
                allow_busy_host=args.allow_busy_host,
                extended_window=args.extended_window,
            )

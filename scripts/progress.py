"""Snapshot the four-model matrix and write a private, per-attempt audit trail."""

import csv
import json
import os
from collections import Counter
from datetime import datetime, timezone

from catalog import extract, price_run
from record import ITERATION, PRIVATE, ROOT, TASKS, models

CARDS = sorted((ROOT / "public").glob("prices-????-??-??.json"), reverse=True)
FAMILIES = ("luna", "terra", "sol", "astra")


def read(file):
    return json.loads(file.read_text()) if file.exists() else {}


def failure(folder):
    if (folder / "held.json").exists():
        return read(folder / "held.json")["reason"]
    events = folder / "events"
    if events.exists():
        with events.open("rb") as f:
            f.seek(max(0, events.stat().st_size - 7000))
            tail = f.read().lower()
        for text, label in [
            (b"403 forbidden", "HTTP 403"),
            (b"401 unauthorized", "HTTP 401"),
            (b"usage limit", "usage limit"),
            (b"rate limit", "rate limit"),
            (b"quota reached", "usage limit"),
            (b"out of credits", "usage limit"),
        ]:
            if text in tail:
                return label
    return "no artifact"


def inspect(num, key, folder, archived=None):
    data = archived or read(folder / "record.json") or read(folder / "started.json")
    if not archived and "exit" in data and (folder / "events").exists():
        data = extract(folder, key)
        price_run(data, CARDS)
        if (folder / "held.json").is_file():
            data["sha256"] = read(folder / "held.json").get("sha256")
    reason = ""
    if archived:
        status = (
            "verified"
            if not archived.get("missing")
            and not archived.get("test", {}).get("errors")
            else "held"
        )
        reason = archived.get("interruption", "")
    elif "exit" in data:
        if (folder / "held.json").exists() or not (
            folder / "work/index.html"
        ).is_file():
            status = "held"
            reason = failure(folder)
        else:
            status = "saved"
    elif folder.is_dir():
        status = "running"
    else:
        status = "queued"
    row = {
        "prompt": num,
        "name": TASKS[num]["name"],
        "model": models[key],
        "status": status,
        "reason": reason,
        "effort": data.get("effort", "xhigh"),
    }
    for field in (
        "started",
        "seconds",
        "input",
        "output",
        "cached",
        "reasoning",
        "total",
        "calls",
        "cost",
        "exit",
        "promptHash",
        "sha256",
        "partialUsage",
        "limitSeconds",
        "assetHash",
        "capture",
        "usageReports",
    ):
        row[field] = data.get(field)
    return row


def snapshot():
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    rows = []
    counts = {key: Counter() for key in FAMILIES}
    states = {}
    for num in TASKS:
        for key in FAMILIES:
            attempts = sorted((PRIVATE / "attempts" / num / key).glob("*"))
            for i, folder in enumerate(attempts, 1):
                rows.append({**inspect(num, key, folder), "attempt": i})
            folder = PRIVATE / num / key
            meta = read(ROOT / f"public/runs/{num}/{key}/{ITERATION:02d}/metadata.json")
            row = inspect(num, key, folder, meta)
            rows.append({**row, "attempt": len(attempts) + 1})
            status = row["status"]
            counts[key][status] += 1
            if status != "queued":
                states.setdefault(num, {})[key] = status
    target = ROOT / ".private"
    target.mkdir(exist_ok=True)
    report = target / ("runs.csv" if ITERATION == 1 else f"runs-v{ITERATION}.csv")
    with report.with_suffix(".tmp").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    report.with_suffix(".tmp").replace(report)
    groups = {
        "updated": now,
        "models": {k: models[k] for k in FAMILIES},
        "states": states,
        "retries": len(rows) - len(TASKS) * len(FAMILIES),
    }
    path = (
        ROOT / "public/progress.json"
        if ITERATION == 1
        else target / f"progress-v{ITERATION}.json"
    )
    path.with_suffix(".tmp").write_text(
        json.dumps(groups, separators=(",", ":")) + "\n"
    )
    path.with_suffix(".tmp").replace(path)
    for name, count in counts.items():
        print(name, dict(count))
    print(
        "Retries",
        groups["retries"],
        "prompts",
        len(TASKS),
        "held",
        dict(Counter(r["reason"] for r in rows if r["status"] == "held")),
    )


if __name__ == "__main__":
    os.umask(0o077)
    snapshot()

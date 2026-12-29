"""Snapshot the four-model matrix and write a private, per-attempt audit trail."""

import argparse
import csv
import hashlib
import json
import os
from collections import Counter
from datetime import datetime, timezone

from catalog import extract, price_run, prompts
from record import (
    ENGINE_HASH,
    ITERATION,
    PRIVATE,
    ROOT,
    TASKS,
    comparable_timing,
    models,
)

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
            (b"429 too many requests", "HTTP 429"),
            (b"httpstatuscode': 429", "HTTP 429"),
            (b'httpstatuscode": 429', "HTTP 429"),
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
        # Older private records predate the engine digest. Failed attempts
        # never reached the importer, so verify their preserved runtime here.
        engine = folder / "work/three.js"
        if not data.get("engineHash") and engine.is_file() and not engine.is_symlink():
            data["engineHash"] = hashlib.sha256(engine.read_bytes()).hexdigest()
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
        file = folder / "work/index.html"
        if data.get("interruption") == "Low disk space":
            status = "held"
            reason = "interrupted: low disk space"
        elif (
            (folder / "held.json").exists()
            or file.is_symlink()
            or not file.is_file()
            or not file.stat().st_size
        ):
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
        "wallSeconds",
        "wallSecondsEstimated",
        "wallClockAdjusted",
        "timingComparable",
        "timingNote",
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
        "protocol",
        "variant",
        "usageReports",
        "turnAcceptedSeconds",
        "firstUsageSeconds",
        "lastUsageSeconds",
        "workerLimit",
        "hostCores",
        "hostLoad1",
        "hostLoad1Max",
        "hostLoadOverride",
        "diskStartReserveGiB",
        "diskStopReserveGiB",
        "agentVersion",
        "engineHash",
    ):
        row[field] = data.get(field)
    return row


def attempt_summary(rows):
    """Count all finished submissions including failures superseded by retries."""
    attempts = [r for r in rows if r["status"] in ("verified", "saved", "held")]
    priced = [r for r in attempts if r["cost"] is not None]
    reported = [r for r in attempts if r["total"] is not None]
    return {
        "finished": len(attempts),
        "firstPass": sum(
            r["attempt"] == 1 and r["status"] == "verified" for r in attempts
        ),
        "failed": sum(r["status"] == "held" for r in attempts),
        "retried": sum(r["attempt"] > 1 for r in attempts),
        "timedOut": sum(
            r.get("exit") == -9
            and r.get("limitSeconds") is not None
            and RETRY_REASONS.get(r.get("reason")) != "Low disk space"
            for r in attempts
        ),
        "seconds": round(sum(r["seconds"] or 0 for r in attempts), 2),
        "reported": len(reported),
        "partial": sum(bool(r["partialUsage"]) for r in reported),
        "tokens": sum(r["total"] for r in reported),
        "priced": len(priced),
        "cost": round(sum(r["cost"] for r in priced), 8),
    }


# Map private validation messages to a fixed vocabulary for the public gallery.
# Never expose model output, logs, timestamps, error details or file paths here.
RETRY_REASONS = {
    "browser errors": "Browser error",
    "browser capture": "Capture failed",
    "incomplete script": "Incomplete script",
    "audio playback error": "Audio playback failed",
    "no artifact": "No file saved",
    "interrupted: low disk space": "Low disk space",
    "interrupted: disk pressure": "Low disk space",
    "occluded opening and Home view": "Obstructed opening view",
    "unchanged source throughout playback": "No change during playback",
    "HTTP 403": "Service unavailable",
    "HTTP 429": "Rate limit",
    "HTTP 401": "Service unavailable",
    "usage limit": "Usage limit",
    "asset reference": "Missing input reference",
    "changed input": "Input mismatch",
}


def held_breakdown(rows):
    """Summarize each held attempt once without revealing unpublished material."""
    families = {models[key]: key for key in FAMILIES}
    grouped = {}
    for row in rows:
        if row["status"] != "held":
            continue
        family = families[row["model"]]
        label = RETRY_REASONS.get(row["reason"], "Validation failed")
        grouped.setdefault(label, {}).setdefault(family, []).append(row)

    def totals(attempts):
        reported = [r for r in attempts if r["input"] is not None and r["output"] is not None]
        priced = [r for r in attempts if r["cost"] is not None]
        timed = [r for r in attempts if r["seconds"] is not None]
        return {
            "count": len(attempts),
            "timed": len(timed),
            "seconds": round(sum(r["seconds"] for r in timed), 2),
            "reported": len(reported),
            "partial": sum(bool(r["partialUsage"]) for r in reported),
            "input": sum(r["input"] for r in reported),
            "output": sum(r["output"] for r in reported),
            "priced": len(priced),
            "partialPrices": sum(bool(r["partialUsage"]) for r in priced),
            "cost": round(sum(r["cost"] for r in priced), 8),
        }

    return {
        label: {key: totals(attempts) for key, attempts in items.items()}
        for label, items in sorted(grouped.items())
    }


def earlier_attempts(rows):
    """Only expose measurements for earlier tries of a published result."""
    held = {}
    published = {}
    families = {models[key]: key for key in FAMILIES}
    for r in rows:
        model = families.get(r["model"])
        if not model or r["prompt"] not in TASKS:
            continue
        result = f"{r['prompt']}/{model}/01"
        if r["status"] == "held":
            held.setdefault(result, {})[r["attempt"]] = r
        elif r["status"] == "verified" and r["attempt"] > 1:
            published[result] = r["attempt"]
    summaries = {}
    for result, attempt in published.items():
        prior = held.get(result, {})
        if set(prior) != set(range(1, attempt)):
            continue
        summaries[result] = [
            {
                "outcome": RETRY_REASONS.get(r["reason"], "Validation failed"),
                "seconds": r["seconds"],
                "input": r["input"],
                "output": r["output"],
                "cost": r["cost"],
                "partialUsage": bool(r["partialUsage"]),
            }
            for _, r in sorted(prior.items())
        ]
    return summaries


def first_delivery(rows):
    """Show outcomes on the same five-minute tasks, even when the clock ran out."""
    first = {
        (r["prompt"], r["model"]): r
        for r in rows
        if r["attempt"] == 1 and r["status"] in ("verified", "held")
    }
    summary = {f: {"finished": 0, "deadline": 0, "held": 0} for f in FAMILIES}
    ids = []
    for p in prompts:
        if p["rules"] != "benchmark":
            continue
        group = {f: first.get((p["id"], models[f])) for f in FAMILIES}
        if not all(
            r
            and r["limitSeconds"] == 300
            and r["effort"] == "xhigh"
            and comparable_timing(r)
            and r["exit"] in (0, -9)
            and r["reason"] != "browser capture"
            and r["promptHash"] == p["hash"]
            and r["assetHash"] == p.get("assetHash")
            and r["engineHash"] == ENGINE_HASH
            for r in group.values()
        ):
            continue
        if any(
            len({r[k] for r in group.values()}) != 1
            for k in ("capture", "agentVersion")
        ):
            continue
        ids.append(p["id"])
        for family, r in group.items():
            if r["status"] == "held":
                summary[family]["held"] += 1
            elif r["exit"] == -9:
                summary[family]["deadline"] += 1
            else:
                summary[family]["finished"] += 1
    return {"prompts": ids, "outcomes": summary}


def snapshot(*, paused=False):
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
            attempt = max(len(attempts) + 1, meta.get("attempt", 1))
            rows.append({**row, "attempt": attempt})
            status = row["status"]
            # A preserved failure remains held between archiving and the next
            # launch. Its attempt is already counted above, so only the
            # matrix state changes here.
            if status == "queued" and attempts:
                previous = inspect(num, key, attempts[-1])
                if previous["status"] == "held":
                    status = "held"
            counts[key][status] += 1
            if status != "queued":
                states.setdefault(num, {})[key] = status
    if paused and any(r["status"] in ("running", "saved") for r in rows):
        raise ValueError(
            "Finish generation and collect pending files before marking a snapshot paused"
        )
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
        "paused": paused,
        "models": {k: models[k] for k in FAMILIES},
        "states": states,
        "firstDelivery": first_delivery(rows),
        "heldBreakdown": held_breakdown(rows),
        **({"earlierAttempts": earlier_attempts(rows)} if ITERATION == 1 else {}),
        "attempts": {
            key: attempt_summary([r for r in rows if r["model"] == models[key]])
            for key in FAMILIES
        },
        "retries": sum(r["attempt"] > 1 and r["status"] != "queued" for r in rows),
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
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--paused",
        action="store_true",
        help="Label a stopped, fully collected batch as paused in the public snapshot",
    )
    snapshot(paused=parser.parse_args().paused)

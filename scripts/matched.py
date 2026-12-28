"""Export matched, complete submissions with incremental request measurements.

One CLI user instruction can generate many model requests. Count distinct
cumulative usage reports as a proxy for requests. Compare these only on the
same recorder. This describes browser eligibility, never semantic accuracy.
"""

import argparse
import json
import sys

from progress import FAMILIES
from record import ROOT, comparable_timing, models


def matches(archive, require_reports=True):
    by_id = {run["id"]: run for run in archive["runs"]}
    for task in archive["prompts"]:
        group = {family: by_id.get(f"{task['id']}/{family}/01") for family in FAMILIES}
        if not all(
            r
            and r["model"] == models[family]
            and r["effort"] == "xhigh"
            and comparable_timing(r)
            and r.get("attempt", 1) == 1
            and r.get("exit") == 0
            and not r.get("interruption")
            and not r.get("partialUsage")
            and not r.get("missing")
            and r.get("test", {}).get("errors") == 0
            and r.get("promptHash") == task["hash"]
            and r.get("assetHash") == task.get("assetHash")
            and all(
                r.get(k) is not None
                for k in ("input", "output", "cached", "total", "cost")
            )
            and all(
                r.get(k) == group["luna"].get(k)
                for k in ("capture", "limitSeconds", "agent")
            )
            and (
                not require_reports
                or (r.get("capture") == "Codex CLI stream" and r.get("usageReports"))
            )
            for family, r in group.items()
        ):
            continue
        yield group


def row(run):
    result = {
        "task_id": run["prompt"],
        "passed": True,
        "turns": run["usageReports"],
        "prompt_tokens": run["input"],
        "completion_tokens": run["output"],
        "cached_prompt_tokens": run["cached"],
        "elapsed_seconds": run["seconds"],
        "cost_usd": run["cost"],
    }
    if run.get("calls") is not None:
        result["tool_calls"] = run["calls"]
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", choices=FAMILIES, default="luna")
    parser.add_argument("--candidate", choices=FAMILIES, required=True)
    parser.add_argument("--area", help="Exact class name")
    args = parser.parse_args()
    if args.baseline == args.candidate:
        parser.error("Choose different models")
    data = json.loads((ROOT / "public/catalog.json").read_text())
    if args.area:
        data["prompts"] = [p for p in data["prompts"] if p["class"] == args.area]
    pairs = list(matches(data))
    if not pairs:
        parser.error("No matching four-way results with complete request counts")
    json.dump(
        {
            "baseline": [row(g[args.baseline]) for g in pairs],
            "candidate": [row(g[args.candidate]) for g in pairs],
        },
        sys.stdout,
        indent=2,
    )
    print()


if __name__ == "__main__":
    main()

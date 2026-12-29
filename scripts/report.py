"""Summarize the four-model matrix without exposing private logs."""

import json
from collections import Counter
from statistics import median
from urllib.parse import quote

from matched import matches
from progress import FAMILIES
from record import ROOT

BASE = "https://dmoliveira.github.io/renderfolio/"


def table(columns, rows):
    print("| " + " | ".join(columns) + " |")
    print("| " + " | ".join("---" for _ in columns) + " |")
    for row in rows:
        print("| " + " | ".join(str(value) for value in row) + " |")
    print()


def money(amount):
    return "≈ $" + f"{amount:,.3f}"


def main():
    data = json.loads((ROOT / "public/catalog.json").read_text())
    matrix = json.loads((ROOT / "public/progress.json").read_text())
    models = matrix["models"]
    tasks = data["prompts"]
    states = matrix["states"]
    n = len(tasks)

    def verified(task, f):
        return states.get(task["id"], {}).get(f) == "verified"

    totals = Counter(k for task in tasks for k in FAMILIES if verified(task, k))
    sets = sum(all(verified(task, f) for f in FAMILIES) for task in tasks)
    when = matrix["updated"][:16].replace("T", " ")
    print("# Four-model benchmark\n")
    print(
        f"Snapshot from {when} UTC. **{sum(totals.values()):,} of {n * len(FAMILIES):,} verified** across {n:,} prompts. [Compare the {sets} complete sets]({BASE}?tab=Prompts&status=complete) or inspect the [full matrix]({BASE}?tab=Progress).\n"
    )
    if matrix.get("paused"):
        print(
            "Generation is paused. The gallery and downloadable kits remain available.\n"
        )
    print("## Coverage\n")
    print(
        "Each prompt has one slot per version at xhigh. A fresh attempt after an error stays in the same slot. The gallery shows the first attempt that passes its browser check. The check looks for visible output and runtime errors. It cannot measure semantic accuracy, visual quality or playability beyond the tested inputs.\n"
    )
    rows = []
    for f in FAMILIES:
        a = matrix["attempts"][f]
        state = Counter(states.get(p["id"], {}).get(f, "queued") for p in tasks)
        assert sum(state.values()) == n
        assert a["finished"] == state["verified"] + state["saved"] + a["failed"]
        rows.append(
            [
                models[f],
                totals[f],
                a["firstPass"],
                state["saved"],
                state["running"],
                state["held"],
                state["queued"],
            ]
        )
    table(
        [
            "Model",
            "Verified",
            "On first try",
            "Awaiting check",
            "Running",
            "Held",
            "Queued",
        ],
        rows,
    )
    first = matrix.get("firstDelivery")
    if first and first["prompts"]:
        size = len(first["prompts"])
        print("## First attempts with a five-minute limit\n")
        print(
            f"All four models received the same inputs on **{size} shared prompts** in the expanded suite. Each had five minutes at xhigh. This comparison retains timeouts and held first attempts even if a later retry passed. It excludes incomplete groups, mismatched settings and collection errors. A file can pass the browser check even if time ran out while its author was working.\n"
        )
        rows = []
        for f in FAMILIES:
            result = first["outcomes"][f]
            assert sum(result.values()) == size
            passed = result["finished"] + result["deadline"]
            rows.append(
                [
                    models[f],
                    result["finished"],
                    result["deadline"],
                    result["held"],
                    f"{passed}/{size} ({passed / size:.1%})",
                ]
            )
        table(
            [
                "Model",
                "Verified on normal exit",
                "Verified at limit",
                "Held",
                "Verified total",
            ],
            rows,
        )
    print("## Work across all finished attempts\n")
    print(
        "Counts below include failed and superseded attempts. An interrupted run can still have a working file. Elapsed hours add the individual clocks, which overlap in real time. A partial count ends at the last usage report. Missing measurements are excluded. USD values apply the [rate card](../public/prices-2026-12-25.json) to reported usage and may differ from subscription charges.\n"
    )
    rows = []
    for f in FAMILIES:
        a = matrix["attempts"][f]
        rows.append(
            [
                models[f],
                a["finished"],
                a["retried"],
                a["failed"],
                a["timedOut"],
                f"{a['seconds'] / 3600:,.2f}",
                f"{a['tokens']:,}" if a["reported"] else "—",
                a["partial"],
                a["finished"] - a["reported"],
                a["priced"],
                money(a["cost"]) if a["priced"] else "—",
            ]
        )
    table(
        [
            "Model",
            "Finished",
            "Retries",
            "Held attempts",
            "At limit",
            "Hours",
            "Tokens",
            "Partial",
            "Missing usage",
            "Priced",
            "Est. USD",
        ],
        rows,
    )
    if breakdown := matrix.get("heldBreakdown"):
        print("### Why attempts were held\n")
        print(
            "Each held attempt appears once, including earlier tries that a later result replaced. "
            "A stop at the disk reserve cuts the recording short. These runs are excluded from time comparisons. "
            f"[Compare counts, tokens, time and costs by model]({BASE}?tab=Progress&attempts=1).\n"
        )
        failure_rows = []
        for reason, group in breakdown.items():
            counts = [group.get(key, {}).get("count", 0) for key in FAMILIES]
            cost = sum(row["cost"] for row in group.values())
            priced = sum(row["priced"] for row in group.values())
            partial = sum(row["partialPrices"] for row in group.values())
            failure_rows.append([
                reason, *counts, sum(counts),
                f"{priced}/{sum(counts)}", partial, money(cost) if priced else "—",
            ])
        table(
            ["Cause", *(k.title() for k in FAMILIES), "Total", "Priced", "Partial prices", "Est. USD"],
            sorted(failure_rows, key=lambda row: -row[1 + len(FAMILIES)]),
        )
    print("## Matched first attempts\n")
    groups = list(matches(data, require_reports=False))
    print(
        f"The following medians use **{len(groups)} common prompts** with the same inputs, time allowance and recorder per prompt. All four models finished normally, passed the browser check and reported complete usage and prices. This selection favors tasks all four could finish. [Inspect the rows or export a CSV]({BASE}?tab=Statistics&matched=1).\n"
    )
    if groups:
        rows = []
        for f in FAMILIES:
            group = [g[f] for g in groups]
            stats = [
                f"{median(r[k] for r in group):,.1f}"
                for k in ["seconds", "input", "cached", "output", "total"]
            ]
            rows.append([models[f], *stats, money(median(r["cost"] for r in group))])
        table(
            [
                "Model",
                "Seconds",
                "Input",
                "Cached input",
                "Output",
                "Total tokens",
                "Est. USD",
            ],
            rows,
        )
    subset = list(matches(data, require_reports=False, exclude_browser_overlap=True))
    if len(subset) < len(groups):
        print(
            f"A browser from a previous run may have been open during {len(groups) - len(subset)} of these prompts. "
            f"[Compare the remaining {len(subset)}]({BASE}?tab=Statistics&matched=1&overlap=exclude) "
            "or [review the timing audit](browser-audit.md).\n"
        )
    measured = list(matches(data))
    if measured:
        print("### Additional model requests\n")
        print(
            f"On {len(measured)} of those prompts the CLI also recorded distinct cumulative usage updates. These approximate the number of model requests inside one user turn. The last column flags extra steps relative to Luna at equal browser eligibility. Check the actual results before deciding whether the extra steps paid off.\n"
        )
        rows = []
        for f in FAMILIES:
            delta = [
                group[f]["usageReports"] - group["luna"]["usageReports"]
                for group in measured
            ]
            rows.append(
                [
                    models[f],
                    sum(group[f]["usageReports"] for group in measured),
                    f"{sum(delta):+,}" if f != "luna" else "Baseline",
                    sum(d > 0 for d in delta) if f != "luna" else "—",
                ]
            )
        table(
            [
                "Model",
                "Usage updates",
                "Difference from Luna",
                "Prompts with extra steps",
            ],
            rows,
        )
    print("## Verified by area\n")
    rows = []
    for area in dict.fromkeys(p["class"] for p in tasks):
        group = [p for p in tasks if p["class"] == area]
        completed = sum(all(verified(p, f) for f in FAMILIES) for p in group)
        rows.append(
            [
                f"[{area}]({BASE}?tab=Prompts&class={quote(area, safe='')})",
                len(group),
                *[sum(verified(p, f) for p in group) for f in FAMILIES],
                completed,
            ]
        )
    table(["Area", "Prompts", *(f.title() for f in FAMILIES), "Complete sets"], rows)
    print(
        "See the [prompt directory](../prompts/README.md), [reproduction guide](reproducing.md) and [report generator](../scripts/report.py)."
    )


if __name__ == "__main__":
    main()

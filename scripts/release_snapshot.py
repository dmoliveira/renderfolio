"""Summarize the checked-out archive or a named revision for release notes."""

from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import subprocess


def coverage(matrix, catalog):
    models = matrix["models"]
    prompts = {p["id"] for p in catalog["prompts"]}
    if not prompts or not models or len(prompts) != len(catalog["prompts"]):
        raise ValueError("Expected one record per prompt")
    states = matrix["states"]
    verified = {
        f"{p}/{key}/01"
        for p, by_model in states.items()
        for key in models
        if by_model.get(key) == "verified"
    }
    delivered = set()
    for run in catalog["runs"]:
        key = run["id"].split("/")[1]
        if key not in models or run["iteration"] != 1:
            continue
        if run.get("missing") or run.get("test", {}).get("errors"):
            continue
        if run["model"] != models[key] or run["id"] in delivered:
            raise ValueError(f"Unexpected or repeated model in {run['id']}")
        delivered.add(run["id"])
    if delivered != verified or not states.keys() <= prompts:
        raise ValueError("Catalog and verified prompt slots disagree")
    complete = sum(
        all(states.get(p, {}).get(key) == "verified" for key in models)
        for p in prompts
    )
    breakdown = {}
    for key, model in models.items():
        counts = Counter(states.get(p, {}).get(key, "queued") for p in prompts)
        first = matrix["attempts"][key]["firstPass"]
        if not 0 <= first <= counts["verified"]:
            raise ValueError(f"Invalid first-attempt count for {model}")
        breakdown[model] = (counts["verified"], first, counts["held"], counts["queued"])
    return {
        "prompts": len(prompts),
        "complete": complete,
        "verified": len(verified),
        "entries": len(catalog["runs"]),
        "models": breakdown,
    }


def snapshot(revision=None):
    def read(name):
        path = "public/" + name + ".json"
        if not revision:
            return json.loads(Path(path).read_bytes())
        return json.loads(subprocess.check_output(["git", "show", f"{revision}:{path}"]))

    if revision:
        revision = subprocess.check_output(
            ["git", "rev-parse", "--verify", "--end-of-options", revision + "^{commit}"],
            text=True,
        ).strip()
    return coverage(read("progress"), read("catalog"))


def summary(latest, previous=None):
    def show(field):
        count = latest[field]
        if previous is None:
            return f"{count:,}"
        return f"{count:,} ({count - previous[field]:+,})"

    print(f"**{show('complete')} complete sets** across {latest['prompts']:,} prompts. "
          f"{show('verified')} verified first-iteration results. "
          f"{show('entries')} gallery entries including repeats and other models.\n")
    print("| Model | Verified | First try | Held | Queued |")
    print("| --- | ---: | ---: | ---: | ---: |")
    for name, counts in latest["models"].items():
        columns = " | ".join(f"{n:,}" for n in counts)
        print(f"| {name} | {columns} |")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("revision", nargs="?", help="Commit or tag, defaulting to local files")
    cli.add_argument("--since", help="Previous release tag or commit for net changes")
    args = cli.parse_args()
    summary(snapshot(args.revision), snapshot(args.since) if args.since else None)

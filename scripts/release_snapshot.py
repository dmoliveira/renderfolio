"""Summarize the checked-out archive or a named revision for release notes."""

from argparse import ArgumentParser
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory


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


MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
COLUMNS = (
    "| Date (UTC) | Complete sets | Verified | Held | Change |\n"
    "| --- | ---: | ---: | ---: | --- |\n"
)


def add_note(text, latest, note, day):
    """Build a dated entry above earlier updates without changing a tagged snapshot."""
    if not note.strip() or "|" in note or len(note.splitlines()) != 1:
        raise ValueError("Use a single line of text without table separators")
    note = note.strip()
    version = re.search(r"^\| \[(v\d+\.\d+\.\d+)\]\(\1\.md\) \|", text, re.M)
    if not version or text.count("## Between releases\n") != 1:
        raise ValueError("Check the latest tag and the Between releases section")
    heading = f"## Since {version[1]}\n\n{COLUMNS}"
    if "## Since " not in text:
        text = text.replace("## Between releases\n", heading + "\n## Between releases\n")
    if text.count(heading) != 1 or text.count("## Since ") != 1:
        raise ValueError(f"Expected one update table for {version[1]}")
    before, _, previous = text.partition(heading)
    held = sum(row[2] for row in latest["models"].values())
    stamp = f"{day.day} {MONTHS[day.month - 1]} {day.year}"
    row = (f"| {stamp} | {latest['complete']:,} | {latest['verified']:,} | "
           f"{held:,} | {note} |\n")
    if previous.startswith(row):
        return text, row
    if f" | {note} |\n" in previous.partition("## Between releases\n")[0]:
        raise ValueError("That update is already in the release notes")
    return before + heading + row + previous, row


def publish_note(latest, note, dry_run):
    path = Path("docs/releases/README.md")
    original = path.read_text(encoding="utf-8")
    candidate, row = add_note(original, latest, note, datetime.now(timezone.utc).date())
    # Use the same parser and link checks as the public Progress panel.
    check = subprocess.run(
        ["node", "scripts/verify-release.mjs", "--stdin"],
        input=candidate, capture_output=True, text=True,
    )
    if check.returncode:
        raise ValueError("Release checks failed\n" + check.stdout + check.stderr)
    if not dry_run and candidate != original:
        with TemporaryDirectory(dir=path.parent) as directory:
            temp = Path(directory) / path.name
            temp.write_text(candidate, encoding="utf-8")
            temp.chmod(path.stat().st_mode & 0o777)
            if path.read_text(encoding="utf-8") != original:
                raise ValueError("The index changed while checking it. Try again.")
            temp.replace(path)
    print(row, end="")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("revision", nargs="?", help="Commit or tag, defaulting to local files")
    cli.add_argument("--since", help="Previous release tag or commit for net changes")
    cli.add_argument("--note", help="Prepend a dated update using local first-iteration counts")
    cli.add_argument("--dry-run", action="store_true", help="Validate and preview the new row")
    args = cli.parse_args()
    if args.note is None:
        if args.dry_run:
            cli.error("--dry-run requires --note")
        summary(snapshot(args.revision), snapshot(args.since) if args.since else None)
    else:
        if args.revision or args.since:
            cli.error("--note uses the local catalog only")
        try:
            publish_note(snapshot(), args.note, args.dry_run)
        except ValueError as exc:
            cli.error(str(exc))

import datetime
import hashlib
import json
import pathlib
import re

from record import ITERATION, PRIVATE, ROOT, TASKS, instructions, models

P = pathlib.Path
prompts = []
for num, task in TASKS.items():
    prompt = instructions(num)
    prompts.append(
        {
            **task,
            "game": task.get("game", task["class"] == "Games"),
            "text": prompt,
            "hash": hashlib.sha256(prompt.encode()).hexdigest(),
        }
    )


def stream_timing(events, duration):
    """Use observed CLI acknowledgements and output-bearing reports only."""
    if duration is None:
        return {}
    offsets = {}
    for event in events:
        stamp = event.get("elapsedSeconds")
        if type(stamp) not in (float, int) or not 0 <= stamp <= duration:
            continue
        if event.get("type") == "turn.started":
            offsets.setdefault("turnAcceptedSeconds", stamp)
        elif (
            event.get("type") == "turn.usage"
            and (event.get("usage", {}).get("output_tokens") or 0) > 0
            and "turnAcceptedSeconds" in offsets
            and stamp >= offsets.get("lastUsageSeconds", offsets["turnAcceptedSeconds"])
        ):
            offsets.setdefault("firstUsageSeconds", stamp)
            offsets["lastUsageSeconds"] = stamp
    return offsets


def extract(folder, key):
    data = json.loads((folder / "record.json").read_text())
    events = []
    with (folder / "events").open() as stream:
        for line in stream:
            try:
                events.append(json.loads(line))
            except ValueError:
                pass
    usage = {}
    calls = 0
    for e in events:
        if (
            e.get("type") == "thread.started"
            and e.get("agent_version")
            and data.get("capture") == "Codex CLI stream"
        ):
            data["agentVersion"] = e["agent_version"]
        if e.get("type") == "turn.completed":
            usage = e.get("usage") or {}
        if e.get("event") == "result":
            usage = e["result"].get("usage") or {}
        if e.get("type") == "result":
            usage = e.get("usage") or {}
            if "inputTokens" in usage:
                # Grok's stream excludes cache reads from input. Match the CLI session totals.
                usage = {
                    "input_tokens": usage["inputTokens"]
                    + usage.get("cacheReadTokens", 0)
                    + usage.get("cacheWriteTokens", 0),
                    "output_tokens": usage["outputTokens"],
                    "cached_input_tokens": usage.get("cacheReadTokens"),
                    "reasoning_output_tokens": usage.get("reasoningTokens"),
                }
        if e.get("type") == "tool_call" and e.get("subtype") == "completed":
            calls += 1
        if e.get("type") == "item.completed" and e["item"]["type"] == "tool_call":
            calls += 1
        if (
            e.get("step_update", {}).get("tool_name")
            and e["step_update"]["state"] == "DONE"
        ):
            calls += 1
    if data.get("capture") == "Codex CLI stream":
        data.update(stream_timing(events, data.get("seconds")))
        reports = {
            e["usage"]["total_tokens"]
            for e in events
            if e.get("type") == "turn.usage" and e.get("usage", {}).get("total_tokens")
        }
        if reports:
            data["usageReports"] = len(reports)
    if not usage and data.get("capture") == "Codex CLI stream":
        usage = next(
            (e["usage"] for e in reversed(events) if e.get("type") == "turn.usage"), {}
        )
        if usage:
            data["partialUsage"] = True
    if not usage and data.get("limitSeconds"):
        thread = next(
            (e["thread_id"] for e in events if e.get("type") == "thread.started"), None
        )
        if thread:
            for session in (P.home() / ".codex/sessions").glob(
                f"*/*/*/rollout-*-{thread}.jsonl"
            ):
                for line in session.open():
                    if '"token_count"' not in line:
                        continue
                    payload = json.loads(line)["payload"]
                    if payload.get("type") == "token_count" and payload.get("info"):
                        usage = payload["info"]["total_token_usage"]
                        data["partialUsage"] = True
    a, b = usage.get("input_tokens"), usage.get("output_tokens")
    data.update(
        input=a,
        output=b,
        cached=usage.get(
            "cached_input_tokens",
            usage.get("cache_read_tokens", usage.get("cache_read_input_tokens")),
        ),
        reasoning=usage.get("reasoning_output_tokens", usage.get("thinking_tokens")),
        total=usage.get(
            "total_tokens", a + b if a is not None and b is not None else None
        ),
        calls=calls or None,
        cost=None,
    )
    return data


def import_legacy():
    for p in prompts:
        for key, model in models.items():
            folder = PRIVATE / p["id"] / key
            index = folder / "work/index.html"
            if not (folder / "record.json").exists():
                continue
            if (
                p.get("collection", "Original") != "Original"
                or (folder / "started.json").exists()
            ):
                continue
            data = extract(folder, key)
            assert data["promptHash"] == p["hash"]
            assert not index.is_symlink()
            raw = index.read_bytes() if index.is_file() else b""
            co, agent = (
                ("OpenAI", "Codex")
                if model.startswith("gpt")
                else ("Google", "Antigravity")
                if model.startswith("gemini")
                else ("xAI", "Grok Build")
            )
            dest = ROOT / "public/runs" / p["id"] / key / f"{ITERATION:02d}"
            dest.mkdir(parents=True, exist_ok=True)
            data.update(
                company=co,
                agent=agent,
                name={
                    "grok": "Grok 4.7",
                    "helium": "Gemini Helium",
                    "hydrogen": "Gemini Hydrogen",
                }.get(key, key.title()),
                id=f"{p['id']}/{key}/{ITERATION:02d}",
                iteration=ITERATION,
                bytes=len(raw),
                lines=len(raw.splitlines()),
                sha256=hashlib.sha256(raw).hexdigest(),
            )
            if (dest / "metadata.json").exists():
                continue
            if raw:
                (dest / "source.json").write_text(json.dumps(raw.decode()))
            else:
                data["missing"] = True
            (dest / "metadata.json").write_text(json.dumps(data, indent=2) + "\n")


def price_run(item, cards):
    card = next((f for f in cards if f.stem[7:] <= item["started"][:10]), None)
    if item["cost"] is None and card:
        rates = json.loads(card.read_text())["rates"].get(item["model"])
        if rates and all(item[k] is not None for k in ["input", "output", "cached"]):
            uncached = (
                item["input"]
                if item.get("agent") == "Antigravity"
                else item["input"] - item["cached"]
            )
            assert uncached >= 0
            item["cost"] = round(
                (
                    uncached * rates[0]
                    + item["cached"] * rates[1]
                    + item["output"] * rates[2]
                )
                / 1e6,
                8,
            )
            item["estimate"] = card.stem[7:]


def experiment_reports(runs):
    """Index the comparison links in the dated reports, separately by time limit."""
    available = {(r["prompt"], str(r["iteration"])) for r in runs}
    links = re.compile(
        r"https://dmoliveira\.github\.io/renderfolio/\?prompt=(\d{3})&iteration=Run%20([1-9]\d*)\b"
    )
    reports = {}
    for path in sorted((ROOT / "docs").glob("*.md")):
        if not re.fullmatch(r"[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.md", path.name):
            continue
        for prompt, iteration in links.findall(path.read_text()):
            if (prompt, iteration) not in available:
                continue
            key = f"{prompt}/{iteration}"
            if reports.setdefault(key, path.name) != path.name:
                raise ValueError(f"Conflicting experiment reports for {key}")
    return dict(sorted(reports.items()))


def record_file_time(item, modified):
    """Only report a save time that fits inside the observed recording."""
    if "savedSeconds" in item or item.get("wallClockAdjusted"):
        return
    elapsed = item["seconds"]
    wall = item.get("wallSeconds", elapsed)
    delta = modified - datetime.datetime.fromisoformat(item["started"]).timestamp()
    if 0 <= delta <= min(elapsed, wall):
        item["savedSeconds"] = round(delta, 2)
        return
    # A timestamp is evidence about the file, not when the model stopped.
    # The clocks are rounded to hundredths. Do not infer a late save inside
    # that rounding margin or across disagreeing clocks.
    if (
        item.get("interruption") not in ("Five-minute limit", "Ten-minute limit")
        or abs(wall - elapsed) > 5
        or round(delta, 2) <= wall
    ):
        return
    previous = item.get("timingNote") or ""
    if "The file timestamp falls " in previous:
        return
    note = (
        f"The file timestamp falls {delta - wall:.2f} s beyond the recorded duration. "
        "The final save time is unknown."
    )
    item["timingNote"] = (previous + " " + note).strip()
    item["timingComparable"] = False


def build():
    runs = []
    cards = sorted((ROOT / "public").glob("prices-????-??-??.json"), reverse=True)
    for path in sorted((ROOT / "public/runs").glob("*/*/*/metadata.json")):
        item = json.loads(path.read_text())
        if "savedSeconds" not in item and not item.get("missing"):
            local = (
                PRIVATE / item["prompt"] / item["id"].split("/")[1] / "work/index.html"
            )
            if (
                local.is_file()
                and not local.is_symlink()
                and item["iteration"] == ITERATION
                and hashlib.sha256(local.read_bytes()).hexdigest() == item["sha256"]
            ):
                record_file_time(item, local.stat().st_mtime)
        if item.get("exit") and "interruption" not in item:
            log = PRIVATE / item["prompt"] / item["id"].split("/")[1] / "events"
            item["interruption"] = (
                "Quota reached"
                if log.exists() and "Individual quota reached" in log.read_text()
                else "CLI interrupted"
            )
        price_run(item, cards)
        if (
            item.get("assetHash")
            and not item.get("inputMode")
            and not item.get("missing")
        ):
            with (path.parent / "source.json").open() as source:
                if source.read(1) == "{":
                    item["inputMode"] = "Exact input embedded"
        number, key, _ = item["id"].split("/")
        if item["iteration"] == ITERATION and key in models:
            if item.get("capture") == "Codex CLI stream" and "usageReports" not in item:
                folder = PRIVATE / number / key
                if (folder / "events").is_file() and (folder / "record.json").is_file():
                    measured = extract(folder, key)
                    if measured.get("usageReports") and all(
                        measured.get(k) == item.get(k)
                        for k in ("model", "started", "promptHash", "total")
                    ):
                        item["usageReports"] = measured["usageReports"]
            attempts = list((PRIVATE / "attempts" / number / key).glob("*"))
            if attempts:
                item["attempt"] = len(attempts) + 1
        if item != json.loads(path.read_text()):
            path.write_text(json.dumps(item, indent=2) + "\n")
        if item.get("missing") or (path.parent / "preview.jpg").exists():
            runs.append(item)
    temp = ROOT / "public/catalog.tmp"
    temp.write_text(
        json.dumps(
            {"prompts": prompts, "runs": runs, "reports": experiment_reports(runs)},
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n"
    )
    temp.replace(ROOT / "public/catalog.json")


if __name__ == "__main__":
    import_legacy()
    build()

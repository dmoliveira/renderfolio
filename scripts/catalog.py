import hashlib
import json
import pathlib

from record import PRIVATE, ROOT, models

P = pathlib.Path
names = ["Mechanical Watch", "Tropical Island", "Marble Machine"]
prompts = []
for i, name in enumerate(names, 1):
    num = f"{i:03}"
    prompt = "\n".join(
        (ROOT / "prompts" / (x + ".md")).read_text() for x in [num, "common"]
    )
    prompts.append(
        {
            "id": num,
            "name": name,
            "text": prompt,
            "hash": hashlib.sha256(prompt.encode()).hexdigest(),
        }
    )


def extract(folder, key):
    data = json.loads((folder / "record.json").read_text())
    events = []
    for line in (folder / "events").open():
        try:
            events.append(json.loads(line))
        except ValueError:
            pass
    usage = {}
    calls = 0
    for e in events:
        if e.get("type") == "turn.completed":
            usage = e.get("usage") or {}
        if e.get("event") == "result":
            usage = e["result"].get("usage") or {}
        if e.get("type") == "result":
            usage = e.get("usage") or {}
        if e.get("type") == "item.completed" and e["item"]["type"] == "tool_call":
            calls += 1
        if (
            e.get("step_update", {}).get("tool_name")
            and e["step_update"]["state"] == "DONE"
        ):
            calls += 1
    a, b = usage.get("input_tokens"), usage.get("output_tokens")
    data.update(
        input=a,
        output=b,
        cached=usage.get(
            "cached_input_tokens",
            usage.get("cache_read_tokens", usage.get("cache_read_input_tokens")),
        ),
        reasoning=usage.get("reasoning_output_tokens", usage.get("thinking_tokens")),
        total=usage.get("total_tokens", a + b if a != None and b != None else None),
        calls=calls or None,
        cost=None,
    )
    return data


if __name__ == "__main__":
    for p in prompts:
        for key, model in models.items():
            folder = PRIVATE / p["id"] / key
            index = folder / "work/index.html"
            if not (folder / "record.json").exists() or not index.is_file():
                continue
            data = extract(folder, key)
            assert data["promptHash"] == p["hash"]
            assert not index.is_symlink()
            raw = index.read_bytes()
            co, agent = (
                ("OpenAI", "Codex")
                if model.startswith("gpt")
                else ("Google", "Antigravity")
                if model.startswith("gemini")
                else ("xAI", "Grok Build")
            )
            dest = ROOT / "public/runs" / p["id"] / key / "01"
            dest.mkdir(parents=True, exist_ok=True)
            data.update(
                company=co,
                agent=agent,
                name={
                    "grok": "Grok 4.7",
                    "helium": "Gemini Helium",
                    "hydrogen": "Gemini Hydrogen",
                }.get(key, key.title()),
                id=f"{p['id']}/{key}/01",
                iteration=1,
                bytes=len(raw),
                lines=len(raw.splitlines()),
                sha256=hashlib.sha256(raw).hexdigest(),
            )
            if (dest / "metadata.json").exists():
                continue
            (dest / "source.json").write_text(json.dumps(raw.decode()))
            (dest / "metadata.json").write_text(json.dumps(data, indent=2) + "\n")
    runs = []
    for path in sorted((ROOT / "public/runs").glob("*/*/*/metadata.json")):
        item = json.loads(path.read_text())
        if (path.parent / "preview.jpg").exists():
            runs.append(item)
    (ROOT / "public/catalog.json").write_text(
        json.dumps({"prompts": prompts, "runs": runs}, indent=2) + "\n"
    )

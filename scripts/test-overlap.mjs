import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { overlapPrompts } from "../src/timing.js";
const started = "2026-12-29T00:00:00Z",
  closed = "2026-12-29T00:10:00Z";
const events = [{ source: "original", started, closed }];

test("Overlap uses wall time, respects both endpoints and ignores unrelated recordings", () => {
  const lookup = new Map([
    ["original", { prompt: "source", started, seconds: 300 }],
    ["past", { prompt: "001", started, seconds: 300 }],
    ["close", { prompt: "002", started: closed, seconds: 200 }],
    ["delta", { prompt: "003", started, seconds: 295, wallSeconds: 300.5 }],
    ["middle", { prompt: "004", started: "2026-12-29T00:06:00Z", seconds: 10 }],
    ["ignored", { prompt: "005", started, seconds: 301 }],
  ]);
  const ids = ["past", "close", "delta", "middle"];
  assert.deepEqual([...overlapPrompts(lookup, ids, events)], ["003", "004"]);
  lookup.get("original").started = closed;
  assert.equal(overlapPrompts(lookup, ids, events).size, 0);
  lookup.delete("original");
  assert.equal(overlapPrompts(lookup, ids, events).size, 0);
});

test("Gallery and Python filter the same complete prompt groups", () => {
  const read = (p) => JSON.parse(readFileSync(p, "utf8"));
  const lookup = new Map(
    read("public/catalog.json").runs.map((r) => [r.id, r]),
  );
  const [all, retained] = JSON.parse(
    execFileSync(
      "python3",
      [
        "-B",
        "-c",
        `
import json,sys
sys.path.insert(0,"scripts")
from matched import matches
data=json.load(open("public/catalog.json"))
print(json.dumps([[r["id"] for g in matches(data, False, exclude) for r in g.values()] for exclude in (False,True)]))
`,
      ],
      { encoding: "utf8" },
    ),
  );
  const excluded = overlapPrompts(
    lookup,
    all,
    read("docs/browser-overlap.json"),
  );
  const filtered = all.filter((id) => !excluded.has(lookup.get(id).prompt));
  assert.deepEqual(filtered, retained);
  assert.equal(filtered.length, all.length - 4 * excluded.size);
});

import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  parseReleaseIndex,
  releaseLink,
  releaseText,
} from "../src/release-notes.js";
const text = readFileSync("docs/releases/README.md", "utf8");
test("Every dated row and tag in the release index is visible", () => {
  const data = parseReleaseIndex(text);
  assert.equal(
    data.releases.length,
    text.split("\n").filter((s) => s.startsWith("| [v")).length,
  );
  assert.equal(
    data.updates.length,
    text.split("\n").filter((s) => /^\| \d{1,2} [A-Z][a-z]{2} /.test(s)).length,
  );
  assert(data.releases.length >= 2);
  if (data.updates.length) assert.equal(data.since, data.releases[0].tag);
  assert(data.history.some((r) => r.file === "before-v0.1.0.md"));
  assert(data.history.some((r) => r.file === "v0.1.0-to-v0.2.0.md"));
  assert.equal(data.releases.find((r) => r.tag === "v0.1.0").verified, 1191);
  for (const { note } of data.updates) {
    const parts = releaseText(note);
    assert.equal(
      parts.filter((t) => t.href).length,
      [...note.matchAll(/\]\(/g)].length,
    );
  }
});
test("Only gallery comparisons and repository notes become links", () => {
  assert.deepEqual(
    releaseText(
      "Try [it](https://dmoliveira.github.io/renderfolio/?prompt=335&grid=2%C3%972).",
    ),
    [
      { label: "Try ", href: null },
      { label: "it", href: "./?prompt=335&grid=2%C3%972" },
      { label: ".", href: null },
    ],
  );
  assert(releaseLink("../sample.md#result").endsWith("/docs/sample.md#result"));
  assert(releaseLink("test.md").endsWith("/docs/releases/test.md"));
  for (const target of [
    "javascript:alert(1)",
    "../../secret.md",
    "//example.com",
    "https://dmoliveira.github.io.example.com/renderfolio/?prompt=333",
    "/outside.md",
  ])
    assert.equal(releaseLink(target), null);
});
test("No entries are necessary between releases", () => {
  const result = parseReleaseIndex(
    "| [v1.2.3](v1.2.3.md) | 1 Jan 2028 | 600 | 2,500 | Highlights |\n## Between releases\n",
  );
  assert.equal(result.releases[0].verified, 2500);
  assert.equal(result.updates.length, 0);
});

test("The latest public figures match first-iteration coverage", () => {
  const index = parseReleaseIndex(text);
  const { states, models } = JSON.parse(
    readFileSync("public/progress.json", "utf8"),
  );
  const latest = index.updates[0] ?? index.releases[0];
  const families = Object.keys(models);
  const rows = Object.values(states).map((row) => families.map((k) => row[k]));
  const totals = rows.flat();
  const message =
    "Refresh docs/releases/README.md from python3 scripts/release_snapshot.py";
  assert.equal(
    latest.verified,
    totals.filter((state) => state === "verified").length,
    message,
  );
  assert.equal(
    latest.sets,
    rows.filter((row) => row.every((state) => state === "verified")).length,
    message,
  );
  if (index.updates.length) {
    assert.equal(
      latest.held,
      totals.filter((state) => state === "held").length,
      message,
    );
  }
});

test("History, reports and comparison links resolve to local files or playable runs", () => {
  const { releases, history, updates } = parseReleaseIndex(text);
  const { runs } = JSON.parse(readFileSync("public/catalog.json", "utf8"));
  const playable = new Set(
    runs
      .filter((r) => !r.missing && !r.test?.errors)
      .map((r) => r.prompt + "/" + r.iteration),
  );
  const notes = new Set([
    ...releases.map((r) => "releases/" + r.tag + ".md"),
    ...history.map((r) => "releases/" + r.file),
  ]);
  for (const { note } of updates) {
    for (const { href } of releaseText(note)) {
      if (!href) continue;
      if (href.startsWith("./?")) {
        const query = new URLSearchParams(href.slice(2));
        const id = query.get("prompt");
        if (!id) {
          if (query.get("tab") === "Statistics") {
            assert.equal(query.get("matched"), "1");
            assert.equal(query.get("overlap"), "exclude");
          } else
            assert(["Progress", "Library"].includes(query.get("tab")), href);
          continue;
        }
        const iteration = query.get("iteration") ?? "Run 1";
        assert.match(iteration, /^Run [1-9]\d*$/, href);
        assert(playable.has(id + "/" + iteration.slice(4)), href);
      } else {
        const path = new URL(href).pathname;
        assert(
          path.startsWith("/dmoliveira/renderfolio/blob/main/docs/"),
          href,
        );
        notes.add(path.split("/docs/")[1]);
      }
    }
  }
  for (const name of notes)
    assert(readFileSync("docs/" + name, "utf8").trim(), name);
});

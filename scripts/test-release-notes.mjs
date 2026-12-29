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

import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  parseReleaseIndex,
  releaseLink,
  releaseText,
} from "../src/release-notes.js";
import { verifyReleaseNotes } from "./verify-release.mjs";
const text = readFileSync("docs/releases/README.md", "utf8");
const progress = JSON.parse(readFileSync("public/progress.json", "utf8"));
const catalog = JSON.parse(readFileSync("public/catalog.json", "utf8"));
test("The gallery reads all dated updates and opens their reports", () => {
  verifyReleaseNotes(text, progress, catalog);
  const { releases, history } = parseReleaseIndex(text);
  assert(releases.length >= 2);
  assert(history.some((r) => r.file === "before-v0.1.0.md"));
  assert(history.some((r) => r.file === "v0.1.0-to-v0.2.0.md"));
  assert.equal(releases.find((r) => r.tag === "v0.1.0").verified, 1191);
});

const fixture = (note = "Update.", stamp = "31 Dec 2026") =>
  "| [v0.2.0](v0.2.0.md) | 29 Dec 2026 | 0 | 0 | Release |\n" +
  "## Since v0.2.0\n" +
  "| " +
  stamp +
  " | 1 | 3 | 1 | " +
  note +
  " |\n";
const snapshot = {
  models: { luna: "a", terra: "b" },
  states: {
    "001": { luna: "verified", terra: "verified" },
    "002": { luna: "held", terra: "verified" },
  },
};
const sample = {
  runs: [
    { prompt: "001", iteration: 2 },
    { prompt: "002", iteration: 2, missing: true },
    { prompt: "003", iteration: 2, test: { errors: 1 } },
  ],
};
const check = (index) => verifyReleaseNotes(index, snapshot, sample);

test("A draft needs the current tag, counts and an ordered calendar date", () => {
  const entry = fixture();
  check(entry);
  for (const invalid of [
    entry.replace("Since v0.2.0", "Since v0.1.0"),
    fixture("Update.", "31 Feb 2027"),
    fixture("Update.", "28 Dec 2026"),
    entry.replace("1 | 3 | 1", "2 | 3 | 1"),
    entry.replace("1 | 3 | 1", "1 | 4 | 1"),
    entry.replace("1 | 3 | 1", "1 | 3 | 0"),
  ])
    assert.throws(() => check(invalid));
});

test("Check playable iterations, actual tabs and report headings before saving", () => {
  const link = (query) =>
    fixture(
      "[Try it](https://dmoliveira.github.io/renderfolio/?" + query + ")",
    );
  check(link("prompt=001&iteration=Run%202"));
  check(link("tab=Prompts"));
  check(link("tab=Statistics&matched=1&overlap=exclude"));
  check(fixture("[Snapshot](v0.2.0.md#benchmark-snapshot)"));
  for (const invalid of [
    link("prompt=001&iteration=Run%201"),
    link("prompt=002&iteration=Run%202"),
    link("prompt=003&iteration=Run%202"),
    link("tab=Library"),
    link("tab=Statistics&overlap=exclude"),
    fixture("[Outside](https://example.com/)"),
    fixture("[Not a section](v0.2.0.md#missing)"),
    fixture("[Not a file](../does-not-exist.md)"),
  ])
    assert.throws(() => check(invalid));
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

import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFileSync, realpathSync } from "node:fs";
import { parseReleaseIndex, releaseText } from "../src/release-notes.js";
import { pages } from "../src/pages.js";

const read = (file) => readFileSync(file, "utf8");

function checkFigures(latest, { models, states }) {
  const rows = Object.values(states).map((row) =>
    Object.keys(models).map((model) => row[model]),
  );
  const slots = rows.flat();
  const message =
    "Refresh docs/releases/README.md with python3 scripts/release_snapshot.py --note";
  assert.equal(
    latest.verified,
    slots.filter((s) => s === "verified").length,
    message,
  );
  assert.equal(
    latest.sets,
    rows.filter((row) => row.every((s) => s === "verified")).length,
    message,
  );
  if ("held" in latest) {
    assert.equal(
      latest.held,
      slots.filter((s) => s === "held").length,
      message,
    );
  }
}

function checkReport(path, hash) {
  const report = read("docs/" + path).trim();
  assert(report, path);
  if (!hash) return;
  const headings = [...report.matchAll(/^#+ +(.+)$/gm)].map((m) =>
    m[1]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, "")
      .replaceAll(" ", "-"),
  );
  assert(headings.includes(hash.slice(1)), "Missing heading in " + path + hash);
}

function checkLink(href, playable) {
  if (!href.startsWith("./?")) {
    // The gallery parser has already restricted links to local Markdown files.
    const { pathname, hash } = new URL(href);
    const prefix = "/dmoliveira/renderfolio/blob/main/docs/";
    assert(pathname.startsWith(prefix), href);
    checkReport(pathname.slice(prefix.length), hash);
    return;
  }
  const query = new URLSearchParams(href.slice(2));
  const id = query.get("prompt");
  const tab = query.get("tab");
  if (tab !== null) assert(pages.includes(tab), "Unknown gallery tab " + tab);
  assert(id || tab, "Missing prompt or tab in " + href);
  if (query.has("overlap")) {
    assert.equal(tab, "Statistics", href);
    assert.equal(query.get("matched"), "1", href);
    assert.equal(query.get("overlap"), "exclude", href);
  }
  if (id !== null) {
    const iteration = query.get("iteration") ?? "Run 1";
    assert.match(iteration, /^Run [1-9]\d*$/, href);
    assert(
      playable.has(id + "/" + iteration.slice(4)),
      "No playable run for " + href,
    );
  }
}

export function verifyReleaseNotes(text, progress, catalog) {
  const { releases, updates, history, since } = parseReleaseIndex(text);
  assert(releases.length, "Missing latest release");
  assert.equal(
    releases.length,
    text.split("\n").filter((line) => line.startsWith("| [v")).length,
  );
  assert.equal(
    updates.length,
    text.split("\n").filter((line) => /^\| \d{1,2} [A-Z][a-z]{2} /.test(line))
      .length,
  );
  if (updates.length) assert.equal(since, releases[0].tag);
  let last = Infinity;
  for (const { date } of [...updates, ...releases]) {
    const value = Date.parse(date + " 00:00:00 GMT");
    const stamp = new Date(value).toUTCString().slice(5, 16);
    assert.equal(stamp.replace(/^0/, ""), date.replace(/^0/, ""), date);
    assert(value <= last, "Check the date order around " + date);
    last = value;
  }
  checkFigures(updates[0] ?? releases[0], progress);
  const playable = new Set(
    catalog.runs
      .filter((run) => !run.missing && !run.test?.errors)
      .map((run) => run.prompt + "/" + run.iteration),
  );
  for (const { tag } of releases) checkReport("releases/" + tag + ".md");
  for (const { file } of history) checkReport("releases/" + file);
  for (const { note } of updates) {
    const links = releaseText(note).filter((part) => part.href);
    assert.equal(
      links.length,
      [...note.matchAll(/\]\(/g)].length,
      "Unsupported link in " + note,
    );
    for (const { href } of links) checkLink(href, playable);
  }
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    verifyReleaseNotes(
      read(process.argv[2] === "--stdin" ? 0 : "docs/releases/README.md"),
      JSON.parse(read("public/progress.json")),
      JSON.parse(read("public/catalog.json")),
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

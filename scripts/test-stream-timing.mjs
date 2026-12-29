// Verify that the same recorded times reach run details and the exported statistics.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const { runs } = JSON.parse(fs.readFileSync("public/catalog.json"));
const examples = runs.filter(
  (r) => r.firstUsageSeconds != null && r.iteration === 1,
);
// Each detail dialog also runs the submission in an iframe. Use stable
// fixtures for this UI test while still checking every measured CSV record.
const stable = (r) => !r.test?.checks?.some((c) => c.status === "failed");
const current =
  examples.find((r) => r.partialUsage && stable(r)) || examples.find(stable);
const previous = runs.find(
  (r) =>
    r.capture === "Codex CLI stream" &&
    r.iteration === 1 &&
    r.turnAcceptedSeconds == null &&
    stable(r),
);
assert(
  current && previous,
  "Expected CLI runs before and after timing capture",
);
const labels = {
  turnAcceptedSeconds: "CLI accepted turn",
  firstUsageSeconds: "First output report",
  lastUsageSeconds: "Last output report",
};
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.setDefaultTimeout(80000);
  const errors = [];
  page.on("pageerror", (e) => errors.push([page.url(), e.stack || e.message]));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(base).origin
      ? route.continue()
      : route.abort(),
  );
  for (const [run, width] of [
    [previous, 960],
    [current, 390],
    [current, 1440],
  ]) {
    await page.setViewportSize({ width, height: 840 });
    await page.goto(base + "?prompt=" + run.prompt + "&detail=" + run.id, {
      waitUntil: "domcontentloaded",
    });
    const panel = page.locator("dialog[open]");
    await panel.locator("dt").first().waitFor();
    const stats = await panel.evaluate((el) =>
      Object.fromEntries(
        Array.from(el.querySelectorAll("dt"), (dt) => [
          dt.textContent,
          dt.nextElementSibling.textContent,
        ]),
      ),
    );
    for (const [name, label] of Object.entries(labels)) {
      const expected = run[name] == null ? undefined : run[name] + " s";
      assert.equal(
        stats[label],
        expected,
        [width, label, stats[label], expected].join(" "),
      );
    }
    assert(
      await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
      "Run details overflow at " + width,
    );
    console.log("Details", run.id, width);
  }
  await page.goto(base + "?tab=Statistics", { waitUntil: "domcontentloaded" });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export CSV" }).click(),
  ]);
  const csv = fs.readFileSync(await download.path(), "utf8");
  await download.delete();
  const [columns, ...rows] = csv
    .trimEnd()
    .split("\r\n")
    .map((row) => row.slice(1, -1).split('","'));
  assert(Object.keys(labels).every((k) => columns.includes(k)));
  const entries = new Map(rows.map((row) => [row[columns.indexOf("id")], row]));
  for (const run of [previous, ...examples]) {
    const data = entries.get(run.id);
    assert(data, run.id);
    for (const name of Object.keys(labels))
      assert.equal(
        data[columns.indexOf(name)],
        String(run[name] ?? ""),
        run.id + " " + name,
      );
  }
  assert.deepEqual(errors, []);
  console.log(
    "CSV timing fields verified for",
    examples.length,
    "measured records and one earlier run",
  );
} finally {
  await browser.close();
}

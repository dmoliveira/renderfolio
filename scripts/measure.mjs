import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] || "http://127.0.0.1:4285/";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({
    acceptDownloads: true,
    viewport: { width: 1440, height: 940 },
  });
  const { prompts, runs } = await (
    await p.request.get(base + "catalog.json")
  ).json();
  const progress = await (await p.request.get(base + "progress.json")).json();
  const byID = new Map(runs.map((r) => [r.id, r]));
  const errors = [];
  // Keep errors from the host separate from those thrown by a historical
  // submission. Only an already documented startup failure can take this
  // path, and it must also display a recovery control during the test.
  const playbackErrors = new Set();
  p.on("pageerror", (e) => {
    const id = new URL(p.url()).searchParams.get("detail");
    if (
      id &&
      /\n\s+at .*about:srcdoc:\d+/.test(e.stack ?? "") &&
      byID
        .get(id)
        ?.test?.checks?.some(
          (check) =>
            check.status === "failed" &&
            check.startup?.errorHashes.includes(
              createHash("sha256").update(e.message).digest("hex"),
            ),
        )
    ) {
      playbackErrors.add(id);
      console.warn(
        "Recorded startup failure during history review",
        id,
        e.message,
      );
    } else errors.push(e.message);
  });
  const families = Object.keys(progress.models);
  const selected = [];
  for (const task of prompts) {
    const matches = families.map((key) =>
      byID.get([task.id, key, "01"].join("/")),
    );
    if (
      matches.every(
        (r, i) =>
          r &&
          !r.missing &&
          r.exit === 0 &&
          r.timingComparable !== false &&
          !r.wallClockAdjusted &&
          (r.wallSeconds == null || Math.abs(r.wallSeconds - r.seconds) <= 5) &&
          r.effort === "xhigh" &&
          r.model === progress.models[families[i]] &&
          r.test?.errors === 0 &&
          !r.partialUsage &&
          r.total != null &&
          r.input != null &&
          r.output != null &&
          r.cost != null &&
          r.cached != null &&
          r.promptHash === task.hash &&
          r.assetHash === task.assetHash &&
          (!r.attempt || r.attempt === 1) &&
          !r.interruption &&
          r.agent === matches[0].agent &&
          r.capture === matches[0].capture &&
          r.limitSeconds === matches[0].limitSeconds,
      )
    ) {
      selected.push(...matches);
    }
  }
  await p.goto(base + "?tab=Statistics&model=gpt-6.2-sol");
  const toggle = p.getByRole("button", { name: "Matched four-way" });
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await p.locator(".medians>div").count(), 4);
  assert.equal(
    await p.locator(".measure-cards strong").first().textContent(),
    selected.length.toLocaleString("en-US"),
  );
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("button", { name: "Export CSV" }).click(),
  ]);
  const csv = fs
    .readFileSync(await download.path(), "utf8")
    .trim()
    .split("\r\n");
  await download.delete();
  assert.equal(csv.length, selected.length + 1);
  assert.match(csv[0], /hostLoad1.*hostLoad1Max/);
  assert.match(csv[0], /promptHash.*assetHash.*sha256/);
  const exportedIDs = csv
    .slice(1)
    .map((line) => line.match(/"(\d{3}\/[a-z]+\/01)"/)[1]);
  assert.deepEqual(new Set(exportedIDs), new Set(selected.map((r) => r.id)));
  await p.reload();
  await p.waitForSelector(".medians");
  await p.locator(".totals summary").click();
  assert.equal(await p.locator(".totals tbody tr").count(), 4);
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.getByRole("button", { name: "All sections" }).click();
  await p
    .locator("#site-sections")
    .getByRole("button", { name: "Progress", exact: true })
    .click();
  const first = progress.firstDelivery;
  if (first?.prompts.length) {
    await p.locator(".delivery summary").click();
    assert.equal(await p.locator(".delivery li").count(), 4);
    for (const [index, f] of families.entries()) {
      const r = first.outcomes[f];
      const row = p.locator(".delivery li").nth(index);
      const values = await row.locator(".delivery-counts b").allTextContents();
      assert.deepEqual(values.map(Number), [r.finished, r.deadline, r.held]);
      assert.equal(
        await row.locator(":scope > b").textContent(),
        (((r.finished + r.deadline) * 100) / first.prompts.length).toFixed(1) +
          "% verified",
      );
    }
    for (const width of [360, 768, 1280]) {
      await p.setViewportSize({ width, height: 800 });
      assert(
        await p
          .locator(".delivery")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    }
    await p.locator(".delivery summary").click();
    await p.setViewportSize({ width: 390, height: 844 });
  }
  await p.locator(".attempts summary").click();
  const attemptTable = p.getByRole("table", { name: "Attempts by model" });
  assert.equal(await attemptTable.locator("tbody tr").count(), 4);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const totals = await attemptTable
    .locator("tbody tr td:nth-child(2)")
    .allTextContents();
  for (const [i, f] of families.entries())
    assert.equal(Number(totals[i]), progress.attempts[f].finished);
  const history = Object.entries(progress.earlierAttempts ?? {});
  if (history.length) {
    await p.goto(base + "?tab=Statistics");
    const [all] = await Promise.all([
      p.waitForEvent("download"),
      p.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    const lines = fs
      .readFileSync(await all.path(), "utf8")
      .trim()
      .split("\r\n");
    await all.delete();
    assert.match(
      lines[0],
      /priorOutcomes.*priorSeconds.*priorCost.*priorUsagePartial/,
    );
    for (const [id, tries] of history) {
      const line = lines.find((s) => s.includes('"' + id + '"'));
      assert(line, id);
      const sum = (key, digits) =>
        tries.every((t) => t[key] != null)
          ? Number(tries.reduce((n, t) => n + t[key], 0).toFixed(digits))
          : "";
      const suffix = [
        tries.map((t) => t.outcome).join(" / "),
        sum("seconds", 2),
        sum("input", 0),
        sum("output", 0),
        sum("cost", 8),
        tries.some(
          (t) => t.partialUsage || t.input == null || t.output == null,
        ),
      ]
        .map((v) => '"' + v + '"')
        .join(",");
      assert(line.endsWith(suffix), id);
    }
    const examples = [
      history.find(([, tries]) => tries.every((t) => t.cost != null)),
      history.find(([, tries]) => tries.some((t) => t.cost == null)),
    ].filter(Boolean);
    for (const [id, tries] of examples) {
      const run = byID.get(id);
      await p.goto(base + "?prompt=" + run.prompt + "&detail=" + id);
      const log = p.locator(".retry-log");
      await log.locator("summary").click();
      assert.equal(await log.locator("li").count(), tries.length + 1);
      assert((await log.innerText()).includes(tries[0].outcome));
      assert(
        (await log.locator("li").last().innerText()).includes("Published"),
      );
      if (tries.some((t) => t.cost == null))
        assert.match(
          await log.locator("p").innerText(),
          /lack a cost estimate/,
        );
      for (const width of [320, 390, 768, 1280]) {
        await p.setViewportSize({ width, height: 820 });
        assert(
          await log.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
      }
      if (playbackErrors.has(id)) {
        await p
          .locator(".stage .run-alert")
          .getByRole("button", { name: "Restart this render" })
          .waitFor();
        playbackErrors.delete(id);
      }
    }
  }
  assert.equal(playbackErrors.size, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Matched",
    selected.length / 4,
    "sets, checked every CSV row, mobile overflow and attempt totals.",
  );
} finally {
  await browser.close();
}

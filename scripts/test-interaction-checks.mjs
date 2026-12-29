// Verify browser evidence is discoverable without disclosing it during a blind comparison.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const { runs, reports } = JSON.parse(fs.readFileSync("public/catalog.json"));
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
  });
  const errors = [];
  page.setDefaultTimeout(60000);
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(base).origin
      ? route.continue()
      : route.abort(),
  );
  const cards = page.locator(".grid article");
  const panel = page.locator("dialog[open] .interaction-checks");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const visit = async (prompt, iteration) => {
    const query = new URLSearchParams({
      prompt,
      iteration: "Run " + iteration,
      grid: "2×2",
      family: "gpt",
    });
    await page.goto(base + "?" + query, { waitUntil: "domcontentloaded" });
    await cards.first().waitFor();
  };
  for (const [id, width, issue] of [
    ["119/terra/01", 1440, "failed"],
    ["119/terra/02", 390, "failed"],
    ["261/terra/01", 820, "inconclusive"],
    ["268/sol/01", 390, "failed"],
    ["268/astra/01", 820, "failed"],
    ["270/sol/01", 390, "failed"],
    ["270/sol/02", 820, null],
    ["262/luna/01", 1440, null],
  ]) {
    const run = runs.find((r) => r.id === id);
    assert.ok(run?.test?.checks?.length, id);
    await page.setViewportSize({ width, height: 920 });
    await visit(run.prompt, run.iteration);
    const card = page.locator('.grid article[data-id="' + id + '"]');
    await card.waitFor();
    const flag = card.locator(".check-notice");
    assert.equal(await flag.count(), issue ? 1 : 0);
    if (issue) {
      assert(await flag.isVisible());
      assert(
        (await flag.getAttribute("aria-label")).includes(
          run.test.checks.find((c) => c.status === issue).name,
        ),
      );
    }
    await card.locator(".info").click();
    await panel.waitFor();
    const note = page.getByRole("link", { name: /Experiment report/ });
    const file = reports[run.prompt + "/" + run.iteration];
    assert.ok(file, id);
    assert.equal(
      await note.getAttribute("href"),
      "https://github.com/dmoliveira/renderfolio/blob/main/docs/" + file,
    );
    assert.equal(await note.getAttribute("target"), "_blank");
    assert(await note.isVisible());
    if (id === "270/sol/01") assert.match(file, /batch-270-271/);
    if (id === "270/sol/02") assert.match(file, /first-tracks-10m/);
    assert.equal(await panel.evaluate((el) => el.open), !!issue);
    if (!issue) await panel.locator("summary").click();
    const items = panel.locator("li");
    assert.equal(await items.count(), run.test.checks.length);
    const lines = await items.allTextContents();
    for (const check of run.test.checks) {
      assert(
        lines.some(
          (s) =>
            s.toLowerCase().includes(check.status) && s.includes(check.name),
        ),
      );
    }
    if (issue)
      assert((await items.first().textContent()).toLowerCase().includes(issue));
    assert(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    if (process.env.RENDERFOLIO_TEST_SHOTS) {
      await panel.screenshot({
        path: ".private/check-display-" + width + "-" + run.prompt + ".png",
      });
    }
    await panel.locator("summary").click();
    assert.equal(await panel.evaluate((el) => el.open), false);
    console.log("Verified", id, width, run.test.checks.length, "checks");
  }
  // The host accepts a generic notice from its own sandbox only. Exercise a
  // real uncaught exception in the test browser without changing any files.
  const warning = page.locator("dialog[open] .run-alert");
  const frame = page.locator("dialog[open] .experiment iframe");
  const loaded = page.locator(
    'dialog[open] .experiment iframe[data-loaded="true"]',
  );
  await loaded.waitFor();
  await page.evaluate(() =>
    window.postMessage("renderfolio:runtime-error", "*"),
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => resolve(true))),
  );
  assert.equal(await warning.count(), 0);
  const old = await frame.elementHandle();
  const rendered = await old.contentFrame();
  const error = page.waitForEvent(
    "pageerror",
    (e) => e.message === "intentional playback fixture",
  );
  await rendered.evaluate(() => {
    setTimeout(() => {
      throw new Error("intentional playback fixture");
    }, 0);
  });
  await error;
  assert.deepEqual(errors.splice(0), ["intentional playback fixture"]);
  await warning.waitFor();
  assert(
    !(await warning.textContent()).includes("intentional playback fixture"),
  );
  await warning.getByRole("button", { name: "Restart this render" }).click();
  await warning.waitFor({ state: "hidden" });
  await loaded.waitFor();
  assert.equal(await old.evaluate((el) => el.isConnected), false);
  assert.equal(await loaded.getAttribute("sandbox"), "allow-scripts");
  const fresh = await (await frame.elementHandle()).contentFrame();
  await fresh.evaluate(() =>
    parent.postMessage("renderfolio:runtime-error", "*"),
  );
  await warning
    .getByRole("button", { name: "Dismiss experiment error" })
    .click();
  assert.equal(await warning.count(), 0);
  assert(!fresh.isDetached());
  console.log("Isolated error notice, manual restart and dismissal passed.");
  // The outer dialog uses Escape. Editors own their unmodified keys.
  await page.locator("dialog[open] .dismiss").focus();
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 1440, height: 940 });
  await visit("119", 2);
  await button("Blind").click();
  assert.equal(await page.locator(".check-notice").count(), 0);
  await cards.first().locator(".info").click();
  await page.locator("dialog[open]").waitFor();
  assert.equal(await panel.count(), 0);
  assert(!page.url().includes("terra"));
  assert.equal(
    await page.getByRole("link", { name: /Experiment report/ }).count(),
    0,
  );
  await loaded.waitFor();
  await loaded.focus();
  assert(await loaded.evaluate((el) => document.activeElement === el));
  await page.keyboard.press("Shift+x");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  await button("Reveal").click();
  assert.equal(await page.locator(".check-notice.failed").count(), 1);
  const unchecked = runs.find(
    (r) =>
      r.iteration === 1 &&
      !reports[r.prompt + "/1"] &&
      !r.test?.checks?.length &&
      !r.missing &&
      !r.test?.errors &&
      r.id.includes("/luna/"),
  );
  assert(unchecked);
  await page.goto(
    base + "?prompt=" + unchecked.prompt + "&detail=" + unchecked.id,
    { waitUntil: "domcontentloaded" },
  );
  await page.getByRole("button", { name: "Download run" }).waitFor();
  assert.equal(await panel.count(), 0);
  assert.equal(
    await page.getByRole("link", { name: /Experiment report/ }).count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Blind comparisons and unchecked entries hide interaction checks.",
  );
} finally {
  await browser.close();
}

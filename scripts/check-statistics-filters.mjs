import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const { runs } = JSON.parse(fs.readFileSync("public/catalog.json"));
const lookup = new Map(runs.map((r) => [r.id, r]));
const has = (r, status) => r.test?.checks?.some((c) => c.status === status);
const issue = (r) => has(r, "failed") || has(r, "inconclusive");
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const page = await browser.newPage({
    acceptDownloads: true,
    viewport: { width: 1280, height: 820 },
  });
  const events = [];
  page.on("pageerror", (e) => events.push(e.message.slice(0, 140)));
  page.setDefaultTimeout(25000);
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(base).origin
      ? route.continue()
      : route.abort(),
  );
  const select = page.getByRole("combobox", {
    name: "Interaction checks",
    exact: true,
  });
  const url = () => new URL(page.url()).searchParams;
  const count = async () =>
    Number(
      (
        await page.locator(".measure-cards strong").first().textContent()
      ).replaceAll(",", ""),
    );
  const button = (name) => page.getByRole("button", { name, exact: true });
  const visit = async (query) => {
    await page.goto(base + "?tab=Statistics&" + query, {
      waitUntil: "domcontentloaded",
    });
    await select.waitFor();
  };
  const exported = async () => {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      button("Export CSV").click(),
    ]);
    const [names, ...rows] = fs
      .readFileSync(await download.path(), "utf8")
      .trimEnd()
      .split("\r\n")
      .map((row) => row.slice(1, -1).split('","'));
    await download.delete();
    assert(names.includes("checks") && names.includes("id"));
    const ids = rows.map((row) => row[names.indexOf("id")]);
    assert.equal(ids.length, await count());
    assert.equal(ids.length, new Set(ids).size);
    assert(ids.every((id) => lookup.has(id)));
    return ids.map((id) => lookup.get(id));
  };
  const rows = page.locator(".run-table tbody tr");
  await visit("checks=review");
  assert.equal(await select.inputValue(), "review");
  const review = runs.filter(issue);
  assert.equal(await count(), review.length);
  assert.deepEqual(new Set(await exported()), new Set(review));
  for (const width of [1280, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "page overflow at " + width,
    );
    assert(
      await select.evaluate(
        (el) => el.getBoundingClientRect().right <= innerWidth,
      ),
      "control overflow at " + width,
    );
    if (width <= 390) {
      const box = await rows.first().locator(".row-checks").boundingBox();
      assert(
        box && box.x + box.width <= width,
        "check not visible at " + width,
      );
    }
    if (process.env.RF_FILTER_SHOTS === "1")
      await page.screenshot({ path: ".private/checks-ui-" + width + ".png" });
  }
  await page.setViewportSize({ width: 1280, height: 850 });
  for (const [scope, fn] of [
    ["checked", (r) => r.test?.checks?.length],
    ["passed", (r) => r.test?.checks?.length && !issue(r)],
    ["missing", (r) => !r.test?.checks?.length],
    ["inconclusive", (r) => has(r, "inconclusive")],
    ["failed", (r) => has(r, "failed")],
  ]) {
    await select.selectOption(scope);
    assert.equal(url().get("checks"), scope);
    assert.equal(await count(), runs.filter(fn).length);
  }
  await visit("checks=failed&challenge=Four+Directions&model=gpt-6.2-sol");
  assert.equal(await count(), 1);
  await rows.locator(".row-checks").click();
  await page.locator("dialog[open] .interaction-checks[open]").waitFor();
  assert.equal(url().get("detail"), "339/sol/01");
  assert.match(
    await page.locator("dialog[open] .interaction-checks").innerText(),
    /square on screen/i,
  );
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  assert.equal(await select.inputValue(), "failed");
  await select.selectOption("passed");
  assert.equal(await count(), 0);
  assert(await button("Export CSV").isDisabled());
  await button("Clear interaction filter").click();
  assert.equal(await count(), 1);
  assert.equal(url().get("checks"), null);
  assert.equal(url().get("model"), "gpt-6.2-sol");
  await visit("checks=passed&page=2");
  const initial = await rows.allTextContents();
  assert.equal(initial.length, 75);
  await rows.nth(19).locator(".row-checks").click();
  await page.locator("dialog[open] .interaction-checks").waitFor();
  assert.equal(url().get("page"), "2");
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  assert.equal(url().get("page"), "2");
  assert.deepEqual(await rows.allTextContents(), initial);
  await select.selectOption("review");
  assert.equal(url().get("page"), null);
  await button("Matched four-way").click();
  assert.equal(await select.inputValue(), "review");
  const checkGroups = async () => {
    if (!(await count())) {
      assert(await button("Export CSV").isDisabled());
      assert(await page.locator(".checks-empty").isVisible());
      return new Set();
    }
    const subset = await exported();
    const keys = new Set(subset.map((r) => r.prompt));
    for (const id of keys) {
      const group = subset.filter((r) => r.prompt === id);
      assert.equal(new Set(group.map((r) => r.model)).size, 4);
      assert.equal(group.length, 4);
      assert(group.some(issue));
    }
    return keys;
  };
  const matched = await checkGroups();
  assert(matched.size > 0);
  const overlap = page.locator(".overlap-filter input");
  if (await overlap.count()) {
    const expected = Number(
      (await page.locator(".overlap-filter label").innerText()).match(/\d+/)[0],
    );
    await overlap.check();
    const reduced = await checkGroups();
    assert([...reduced].every((id) => matched.has(id)));
    assert.equal(reduced.size, matched.size - expected);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await select.waitFor();
  assert.equal(await select.inputValue(), "review");
  assert.equal(
    await button("Matched four-way").getAttribute("aria-pressed"),
    "true",
  );
  await page.goto(
    base + "?prompt=339&checks=failed&blind=1&iteration=Run%201&grid=2%C3%972",
    { waitUntil: "domcontentloaded" },
  );
  await page.locator(".grid article").first().waitFor();
  assert.equal(await page.locator(".grid article").count(), 4);
  assert.equal(
    await page.locator(".check-notice,.row-checks,.check-picker").count(),
    0,
  );
  assert.deepEqual(events, []);
  console.log(
    "Verified",
    review.length,
    "review results,",
    matched.size,
    "matched groups, CSV, paging, reset, four widths, blind mode",
  );
} finally {
  await browser.close();
}

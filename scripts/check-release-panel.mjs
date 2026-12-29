import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { parseReleaseIndex } from "../src/release-notes.js";

export async function checkReleasePanel(page, local, capture) {
  const { releases, updates, history } = parseReleaseIndex(
    fs.readFileSync("docs/releases/README.md", "utf8"),
  );
  const toggle = page.locator(".release-toggle");
  const panel = page.locator(".release-notes");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const params = () => new URL(page.url()).searchParams;
  const snap = async (key, width, height) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const metric = await panel.evaluate((el) => ({
      scroll: el.scrollWidth,
      inner: el.clientWidth,
      x: el.getBoundingClientRect().x,
      right: el.getBoundingClientRect().right,
      overflow: [
        ...el.querySelectorAll("li,.release-milestone,.release-toggle"),
      ].filter((n) => n.scrollWidth > n.clientWidth + 1).length,
    }));
    assert(
      metric.scroll <= metric.inner + 1 &&
        metric.overflow === 0 &&
        metric.x >= 0 &&
        metric.right <= width + 1,
      JSON.stringify(metric),
    );
    if (capture)
      await panel.screenshot({
        path: path.join(capture, key + ".jpg"),
        type: "jpeg",
        quality: 86,
        animations: "disabled",
      });
    console.log(key, metric.inner);
  };
  await page.setViewportSize({ width: 1300, height: 940 });
  await page.locator('footer a[href*="updates=1"]').click();
  await toggle.waitFor();
  assert.equal(params().get("tab"), "Progress");
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.equal(
    await panel.locator(".release-milestone").count(),
    releases.length + 1,
  );
  assert.equal(
    await panel.locator(".release-archive a").count(),
    history.length,
  );
  assert.equal(
    await panel.locator(".release-feed li").count(),
    Math.min(3, updates.length),
  );
  const dataset = JSON.parse(fs.readFileSync("public/progress.json", "utf8"));
  const catalog = JSON.parse(fs.readFileSync("public/catalog.json", "utf8"));
  const live = panel.getByRole("meter", { name: "Live verified results" });
  const count = Object.values(dataset.states).reduce(
    (n, row) =>
      n + Object.values(row).filter((val) => val === "verified").length,
    0,
  );
  assert.equal(
    Number(await live.getAttribute("aria-valuemax")),
    catalog.prompts.length * Object.keys(dataset.models).length,
  );
  assert.equal(Number(await live.getAttribute("aria-valuenow")), count);
  await snap("updates-night", 1300, 940);
  await button("Appearance").click();
  await button("Day").click();
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.documentElement.dataset.palette === "day",
  );
  await snap("updates-tablet", 834, 996);
  await snap("updates-narrow", 320, 720);
  if (updates.length > 3) {
    await panel.locator(".show-releases").click();
    assert.equal(
      await panel.locator(".release-feed li").count(),
      updates.length,
    );
    await panel.locator(".show-releases").click();
  }
  await page.goto(local + "?tab=Progress&page=2&status=complete&check=terra");
  await toggle.click();
  assert.equal(params().get("page"), "2");
  assert.equal(params().get("status"), "complete");
  assert.equal(params().get("check"), "terra");
  assert.equal(params().get("updates"), "1");
  await page.reload();
  await page.locator("#release-panel").waitFor();
  await toggle.focus();
  await page.keyboard.press("Enter");
  await page.locator("#release-panel").waitFor({ state: "hidden" });
  assert.equal(params().get("updates"), null);
  assert.equal(params().get("page"), "2");
  await toggle.click();
  if (updates.length > 3) await panel.locator(".show-releases").click();
  const compare = panel.locator('a[href^="./?prompt="]').first();
  if (await compare.count()) {
    const href = new URL(await compare.getAttribute("href"), local);
    await compare.click();
    await button("View prompt").waitFor();
    assert.equal(params().get("prompt"), href.searchParams.get("prompt"));
    await page.goBack();
    await page.locator("#release-panel").waitFor();
  }
  console.log("Release panel checks passed");
}

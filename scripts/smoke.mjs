import { openSection } from "./section-nav.mjs";
import { browserArgs } from "./browser-args.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: browserArgs,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 990 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:4173/");
  await p.waitForSelector(".poster");
  await p.screenshot({ path: "/tmp/renderfolio-desktop.png", fullPage: true });
  for (const layout of ["2×1", "2×2", "3×2", "2×3", "3×3"]) {
    await p.selectOption("[aria-label=Grid]", layout);
    assert((await p.locator("article").count()) <= +layout[0] * +layout[2]);
  }
  await p.getByRole("button", { name: "Blind", exact: true }).click();
  const reveal = p.getByRole("button", { name: "Reveal", exact: true });
  assert(await reveal.isVisible());
  await reveal.click();
  await p.locator(".grid article .info").first().click();
  await p
    .frameLocator("iframe")
    .locator("canvas")
    .first()
    .waitFor({ timeout: 18000 });
  assert.equal(
    await p.locator("iframe").getAttribute("sandbox"),
    "allow-scripts",
  );
  await p.getByRole("button", { name: "Close", exact: true }).click();
  await p.click("text=Choose runs");
  await p.locator("dialog input[name=runs]").first().check();
  await p.click("text=Compare selected");
  assert.equal(await p.locator("article").count(), 1);
  await p.reload();
  await p.waitForSelector("article");
  assert.equal(await p.locator("article").count(), 1);
  for (const tab of [
    "Models",
    "Statistics",
    "Explore",
    "History",
    "Prompts",
    "Compare",
  ])
    await openSection(p, tab);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/renderfolio-mobile.png", fullPage: true });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "Passed desktop, layouts, blind mode, live iframe, selection, deep link, navigation and mobile.",
  );
} finally {
  await browser.close();
}

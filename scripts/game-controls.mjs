import { browserArgs } from "./browser-args.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: browserArgs,
});
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  p.setDefaultTimeout(7000);
  const site = process.argv[2] || "http://localhost:4186/";
  await p.goto(site + "?prompt=005&grid=3×2");
  await p.waitForSelector(".poster");
  await p.locator(".poster").nth(1).click();
  await p.frameLocator("article iframe").locator("canvas").first().waitFor();
  await p.locator("article iframe").focus();
  await p.keyboard.press("s");
  await p.keyboard.press("b");
  assert.equal(await p.locator(".split-view").count(), 0);
  assert.equal(
    await p
      .getByRole("button", { name: "Bookmark prompt" })
      .getAttribute("aria-pressed"),
    "false",
  );
  await p.keyboard.press("Shift+ArrowRight");
  await p.waitForSelector("dialog h2:text-is('gpt-6.2-sol')");
  await p.keyboard.press("Shift+x");
  await p.waitForSelector("dialog", { state: "detached" });
  await p.keyboard.press("1");
  await p.waitForSelector(".stage");
  const first = p.url();
  await p.keyboard.press("Shift+f");
  await p.waitForSelector(".stage:fullscreen");
  await p.frameLocator(".stage iframe").locator("canvas").first().waitFor();
  await p.mouse.click(600, 380);
  await p.keyboard.press("f");
  await p.keyboard.press("x");
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(400);
  assert.equal(p.url(), first);
  await p.keyboard.press("Shift+ArrowRight");
  await p.waitForFunction((url) => location.href !== url, first, {
    timeout: 5000,
  });
  await p.waitForSelector(".stage:fullscreen");
  await p.frameLocator(".stage iframe").locator("canvas").first().waitFor();
  await p.mouse.click(600, 380);
  await p.keyboard.press("Shift+x");
  await p.waitForSelector("dialog", { state: "detached" });
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  console.log("Game key routing and fullscreen passed");
} finally {
  await browser.close();
}

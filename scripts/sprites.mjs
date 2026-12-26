import { browserArgs } from "./browser-args.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
const site = process.argv[2] || "http://localhost:4189/";
const browser = await chromium.launch({ args: browserArgs });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(site + "?prompt=015&subclass=2D%20sprites");
  const task = JSON.parse(fs.readFileSync("prompts/index.json")).find(
    (t) => t.id === "015",
  );
  const sheet = await page.request.get(site + task.asset);
  assert.equal(
    createHash("sha256")
      .update(await sheet.body())
      .digest("hex"),
    task.assetHash,
  );
  await page.waitForSelector(".poster");
  assert.equal(await page.locator(".poster").count(), 4);
  await page.locator("button.play").click();
  await page.waitForFunction(
    () => document.querySelectorAll("iframe").length === 4,
  );
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("iframe")).every(
      (el) => el.srcdoc.length > 0,
    ),
  );
  await page.waitForTimeout(500);
  for (const game of page.frames().slice(1)) {
    await game.locator("canvas").first().waitFor();
    assert(
      await game.evaluate(() =>
        Array.from(document.images).every((i) => i.complete && i.naturalWidth),
      ),
    );
  }
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "/tmp/vesper-comparison.png", fullPage: true });
  await page.locator(".grid article .info").first().click();
  await page.frameLocator("dialog iframe").locator("canvas").first().waitFor();
  await page.waitForTimeout(800);
  await page.keyboard.down("d");
  await page.waitForTimeout(350);
  await page.keyboard.press("j");
  await page.keyboard.press("Space");
  await page.keyboard.up("d");
  await page.keyboard.press("r");
  assert.equal(await page.locator("dialog").count(), 1);
  await page.keyboard.press("Shift+x");
  await page.waitForSelector("dialog", { state: "detached" });
  assert.deepEqual(errors, []);
  console.log("Sprite sheet, four games, viewer input and restart passed");
} finally {
  await browser.close();
}

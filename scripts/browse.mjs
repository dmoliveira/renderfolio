import { openSection } from "./section-nav.mjs";
import { pickCatalog } from "./catalog-picker.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
  });
  const site = process.argv[2] || "http://localhost:4188/";
  const errors = [];
  const data = await (await page.request.get(site + "catalog.json")).json();
  const cases = data.runs.filter((r) => ["005", "007"].includes(r.prompt));
  const available = cases.filter((r) => !r.missing && !r.test?.errors);
  page.on("pageerror", (e) => errors.push(e.message));
  const query = (key) => new URL(page.url()).searchParams.get(key);
  const choose = async (name) => {
    if (await page.locator(".library").isVisible())
      await page
        .getByRole("button", { name: "All areas", exact: true })
        .click();
    if (await page.locator(".classes").count())
      await page
        .locator(".classes")
        .getByRole("button", { name, exact: true })
        .click();
    else
      await pickCatalog(
        page,
        "Area",
        name === "Games" ? "Original games" : name,
      );
  };
  await page.goto(site + "?family=gpt&grid=2×2");
  await page.click("text=Choose runs");
  await page.locator('input[value="001/luna/01"]').check();
  await page.locator('input[value="001/terra/01"]').check();
  await page.click("text=Compare selected");
  await page.keyboard.press("]");
  assert.equal(query("prompt"), "002");
  assert.deepEqual(await page.locator(".version").allTextContents(), [
    "gpt-6-luna",
    "gpt-6.1-terra",
  ]);
  await page.keyboard.press("g");
  await choose("Games");
  await pickCatalog(page, "Topic", "Puzzles");
  assert.equal(await page.locator(".tabs button").count(), 2);
  assert.equal(query("prompt"), "005");
  await page.keyboard.press("]");
  assert.equal(query("prompt"), "007");
  assert.equal(query("grid"), "2×2");
  assert.equal(query("family"), "gpt");
  await page.reload();
  await page.waitForSelector(".tabs .active");
  assert.equal(await page.locator(".tabs button").count(), 2);
  await page.keyboard.press("[");
  assert.equal(query("prompt"), "005");
  await page.click('[aria-label="Previous prompt"]');
  assert.equal(query("prompt"), "007");
  await choose("Art");
  assert.equal(query("prompt"), "010");
  await pickCatalog(page, "Topic", "Famous places");
  await page.click('[aria-label="Previous prompt"]');
  assert.equal(query("prompt"), "014");
  assert.equal(await page.locator(".tabs button").count(), 5);
  await page.screenshot({ path: "/tmp/renderfolio-art.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.screenshot({
    path: "/tmp/renderfolio-art-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 950 });
  for (const tab of ["Prompts", "Explore", "Statistics"]) {
    await openSection(page, tab);
    await choose("Games");
    await pickCatalog(page, "Topic", "Puzzles");
    assert.equal(
      await page
        .locator(
          tab === "Statistics"
            ? "div.table:not(details *) tbody tr"
            : "article",
        )
        .count(),
      tab === "Prompts"
        ? 2
        : tab === "Statistics"
          ? cases.length
          : Math.min(6, available.length),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Class, subclass, link, prompt shortcuts and mobile checks passed",
  );
} finally {
  await browser.close();
}

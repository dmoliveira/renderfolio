import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const site = process.argv[2] || "http://localhost:4173/";
  const p = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
  const response = await p.request.get(
    site + "catalog.json?audit=" + Date.now(),
  );
  assert.deepEqual(
    (await response.json()).runs.map((r) => r.id),
    catalog.runs.map((r) => r.id),
  );
  for (const prompt of catalog.prompts) {
    await p.goto(site + "?prompt=" + prompt.id + "&grid=3×3");
    await p.waitForSelector("article");
    const rows = catalog.runs.filter((r) => r.prompt === prompt.id);
    assert.equal(await p.locator("article").count(), Math.min(rows.length, 9));
    await p.evaluate(() =>
      Promise.all(
        [...document.images].map((img) => {
          img.loading = "eager";
          return img.decode();
        }),
      ),
    );
    await p.screenshot({
      path: "/tmp/renderfolio-" + prompt.id + ".png",
      fullPage: true,
    });
    const companies = new Set(rows.map((r) => r.company));
    for (const co of companies) {
      await p.selectOption('[aria-label="All companies"]', co);
      assert.equal(
        await p.locator("article").count(),
        Math.min(9, rows.filter((r) => r.company === co).length),
      );
    }
  }
  await p.goto(site + "?tab=Statistics");
  await p.waitForSelector("div.table:not(details *) tbody tr");
  assert.equal(
    await p.locator("div.table:not(details *) tbody tr").count(),
    catalog.runs.length,
  );
  await p.selectOption('[aria-label="Sort by"]', "Lowest cost");
  await p.selectOption('[aria-label="All prompts"]', "Mechanical Watch");
  const costs = await p
    .locator("div.table:not(details *) tbody tr td:nth-child(12)")
    .allTextContents();
  assert(
    costs.length > 0 &&
      costs.every((c, i) => !i || Number(c) >= Number(costs[i - 1])),
  );
  await p.screenshot({ path: "/tmp/renderfolio-stats.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    "Catalog, posters, company filters, prompt filter and price order passed on",
    site,
  );
} finally {
  await browser.close();
}

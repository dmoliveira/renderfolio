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
  await checkHeldPanel(page, local, dataset, capture);
  console.log("Release panel checks passed");
}

async function checkHeldPanel(page, local, data, capture) {
  if (!Object.keys(data.heldBreakdown ?? {}).length) return;
  await page.goto(local + "?tab=Progress&attempts=1&page=2");
  const section = page.locator(".held-breakdown");
  const toggle = page.locator("details.attempts > summary");
  const select = section.getByLabel("Held attempt metric");
  await section.waitFor();
  const families = Object.keys(data.models);
  const rows = section.locator("tbody > tr");
  assert.equal(await rows.count(), Object.keys(data.heldBreakdown).length);
  const sums = Object.fromEntries(families.map((f) => [f, 0]));
  for (const row of await rows.all()) {
    const name = await row.locator("th").innerText();
    const values = data.heldBreakdown[name];
    const cells = await row.locator("td").allTextContents();
    assert.deepEqual(
      cells,
      families.map((key) => String(values[key]?.count ?? 0)),
    );
    families.forEach((key, i) => (sums[key] += Number(cells[i])));
  }
  for (const f of families) assert.equal(sums[f], data.attempts[f].failed);
  const snap = async (key, width, height) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const box = await section.evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right, scroll: el.scrollWidth, visible: el.clientWidth };
    });
    assert(
      box.left >= 0 && box.right <= width + 1 && box.scroll <= box.visible + 1,
      JSON.stringify(box),
    );
    const table = section.locator(".table");
    assert(
      await table.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "All four columns fit in " + key,
    );
    if (capture)
      await section.screenshot({
        path: path.join(capture, "holds-" + key + ".jpg"),
        type: "jpeg",
        quality: 87,
        animations: "disabled",
      });
  };
  await snap("count", 1300, 940);
  for (const k of ["seconds", "input", "output", "cost"]) {
    await select.selectOption(k);
    if (k === "input") await snap("input", 320, 844);
    await section.getByText(/Partial or incomplete coverage/).waitFor();
    for (const row of await rows.all()) {
      const values = data.heldBreakdown[await row.locator("th").innerText()];
      const cells = await row.locator("td").allTextContents();
      families.forEach((f, i) => {
        const v = values[f];
        const n =
          v?.[k === "seconds" ? "timed" : k === "cost" ? "priced" : "reported"];
        if (!n) {
          assert.equal(cells[i], "—");
          return;
        }
        const partial =
          k === "seconds" ? 0 : k === "cost" ? v.partialPrices : v.partial;
        assert.equal(cells[i].endsWith("*"), Boolean(partial || n < v.count));
        const raw = cells[i].replace("*", "").replaceAll(",", "");
        if (k === "seconds")
          assert.equal(
            raw,
            Math.floor(v.seconds / 60) +
              "m " +
              String(Math.floor(v.seconds % 60)).padStart(2, "0") +
              "s",
          );
        else if (k === "cost")
          assert.equal(
            raw,
            v.cost > 0 && v.cost < 0.0001
              ? "<$0.0001"
              : "$" + v.cost.toFixed(4),
          );
        else assert.equal(Number(raw), v[k]);
      });
    }
  }
  await snap("cost", 834, 1080);
  await snap("narrow", 320, 844);
  await select.selectOption("count");
  await snap("mobile", 390, 844);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await section.waitFor({ state: "hidden" });
  assert.equal(new URL(page.url()).searchParams.get("attempts"), null);
  assert.equal(new URL(page.url()).searchParams.get("page"), "2");
  await toggle.click();
  await section.waitFor();
  await section.locator('a[href*="status=held"]').click();
  await page.locator("details.attempts").waitFor({ state: "attached" });
  assert.equal(new URL(page.url()).searchParams.get("status"), "held");
  console.log("Held attempt checks passed");
}

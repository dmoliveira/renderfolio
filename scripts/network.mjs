// Simulate transient and permanent errors in Chromium without changing files.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4285/";
const browser = await chromium.launch({ args: browserArgs });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const calls = new Map();
  function firstProblem(path, fault) {
    const url = new URL(path, base).href;
    calls.set(path, 0);
    return page.route(url, (route) => {
      const n = calls.get(path) + 1;
      calls.set(path, n);
      return n === 1 ? fault(route) : route.continue();
    });
  }
  const abort = (route) => route.abort("connectionreset");
  const busy = (route) => route.fulfill({ status: 503, body: "Busy" });
  await firstProblem("catalog.json", busy);
  await firstProblem("progress.json", abort);
  await firstProblem("three.js", abort);
  await firstProblem("assets/references/sheet-1.png", busy);
  await firstProblem("runs/304/luna/01/source.json", abort);
  await page.goto(base + "?prompt=304&family=gpt");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Play render 1");
  await page
    .frameLocator("article iframe")
    .locator("canvas,img,svg")
    .first()
    .waitFor({ state: "attached" });
  for (const [key, n] of calls) assert.equal(n, 2, key);
  for (const [index, response] of [
    { status: 404 },
    { status: 429 },
    { status: 503, headers: { "Retry-After": "60" } },
  ].entries()) {
    const model = ["terra", "sol", "astra"][index];
    const path = "runs/304/" + model + "/01/source.json";
    await firstProblem(path, (route) =>
      route.fulfill({ ...response, body: "Unavailable" }),
    );
    await click("Play render " + (index + 2));
    const card = page.locator('article[data-slot="' + (index + 1) + '"]');
    const view = card.frameLocator("iframe");
    await view.getByText(/unable to load render/i).waitFor();
    assert.equal(calls.get(path), 1, path);
    await click("Restart card " + (index + 2));
    await view.locator("canvas,img,svg").first().waitFor({ state: "attached" });
    assert.equal(calls.get(path), 2, path);
  }
  let outages = 0;
  const repeated = new URL("runs/304/luna/01/source.json", base).href;
  await page.route(repeated, (route) => {
    outages++;
    return busy(route);
  });
  await click("Restart card 1");
  await page
    .locator('article[data-slot="0"]')
    .frameLocator("iframe")
    .getByText(/unable to load render/i)
    .waitFor();
  assert.equal(outages, 2, "A persistent outage must stop after one retry");
  await page.goto(base + "?prompt=011&detail=011/luna/01");
  // The viewer reads the same file before the independent download.
  await page
    .frameLocator("iframe")
    .locator("canvas,svg")
    .first()
    .waitFor({ state: "attached" });
  await firstProblem("runs/011/luna/01/source.json", busy);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    click("Download run"),
  ]);
  assert.equal(await download.failure(), null);
  assert.equal(calls.get("runs/011/luna/01/source.json"), 2);
  await download.delete();
  assert.deepEqual(errors, []);
  console.log(
    "Static downloads recovered once. Missing files, rate limits and Retry-After waited for manual restart.",
  );
} finally {
  await browser.close();
}

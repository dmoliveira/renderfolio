import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.argv[2] || "http://127.0.0.1:4285/";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const models = ["gpt-6-luna", "gpt-6.3-astra"];
  const choose = (name) =>
    p.getByRole("button", { name: "Select " + name, exact: true }).click();
  const versions = () => p.locator(".version").allTextContents();
  const select = () => p.locator(".lineup .play").click();
  const prompt = () =>
    p.getByRole("combobox", { name: "Shared prompt", exact: true });
  await p.goto(base + "?tab=Models");
  await choose(models[1]);
  assert(await p.locator(".lineup .play").isDisabled());
  await choose(models[0]);
  assert.equal(await p.getByLabel("Comparison grid").inputValue(), "2×1");
  assert((await prompt().locator("option").count()) >= 15);
  await prompt().selectOption("011");
  await select();
  await p.waitForSelector(".active-set");
  assert.deepEqual(await versions(), models);
  assert.equal(await p.getByLabel("Grid", { exact: true }).inputValue(), "2×1");
  await p.keyboard.press("]");
  assert.equal(await prompt().inputValue(), "012");
  await p.reload();
  await p.waitForSelector(".active-set");
  assert.deepEqual(await versions(), models);
  await prompt().selectOption("059");
  assert.deepEqual(await versions(), models);
  await p.getByRole("button", { name: "Edit models" }).click();
  await choose("gpt-6.1-terra");
  await choose("gpt-6.2-sol");
  await p.getByLabel("Comparison grid").selectOption("2×2");
  await select();
  assert.equal(await p.locator(".version").count(), 4);
  await p.getByRole("button", { name: "Show all" }).click();
  assert.equal(await p.locator(".active-set").count(), 0);
  await p.goto(base + "?tab=Models");
  await choose("grok-4.7");
  await choose("gemini-4-hydrogen-xhigh");
  assert(await p.locator(".lineup .play").isDisabled());
  await p.getByRole("button", { name: "Clear", exact: true }).click();
  await choose("Qwen4-35B-A3B-4bit");
  await choose(models[0]);
  await prompt().selectOption("002");
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await select();
  assert.deepEqual(await versions(), [models[0], "Qwen4-35B-A3B-4bit"]);
  assert.equal(
    await p.locator("article").nth(1).getAttribute("data-id"),
    "002/qwen/01",
  );
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "Exact model sets, intersection, layout, persistence, non-overlap, multiple iterations and mobile passed.",
  );
} finally {
  await browser.close();
}

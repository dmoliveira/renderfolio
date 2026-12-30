import { browserArgs } from "./browser-args.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: browserArgs });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const press = (k) => p.keyboard.press(k);
  const check = async (selector) =>
    p.waitForSelector(selector, { timeout: 30000 });
  const query = (k) => new URL(p.url()).searchParams.get(k);
  await p.goto(process.argv[2] || "http://localhost:4184/");
  await check(".preset");
  await press("g");
  await check(".preset[aria-pressed=true]");
  assert.equal(await p.locator("article").count(), 4);
  const models = () => p.locator(".version").allTextContents();
  const order = ["gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol", "gpt-6.3-astra"];
  assert.deepEqual(await models(), order);
  await p.selectOption('[aria-label="Sort by"]', "Highest cost");
  assert.equal((await models())[0], order[3]);
  await p.selectOption('[aria-label="Sort by"]', "Model capacity");
  assert.deepEqual(await models(), order);
  await p.selectOption("[aria-label=Grid]", "2×2");
  await press("l");
  assert.equal(query("grid"), "3×2");
  await press("Shift+g");
  await p.getByRole("button", { name: "All areas", exact: true }).click();
  await p.click(".tabs button:nth-child(3)");
  assert.equal(query("family"), "gpt");
  assert.equal(query("grid"), "2×2");
  await p.reload();
  await check(".poster");
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  );
  await p.screenshot({ path: "/tmp/rf-gpt.png" });
  await press("Shift+f");
  await check("main.wide-grid:fullscreen");
  await p.evaluate(() => {
    for (const card of document.querySelectorAll("article"))
      if (card.getBoundingClientRect().bottom > innerHeight)
        throw Error("grid overflow");
  });
  await press("Shift+f");
  await p.waitForFunction(() => !document.fullscreenElement);
  await press("1");
  await check("dialog .stage");
  assert.equal(query("detail"), "003/luna/01");
  await press("f");
  await check(".stage:fullscreen .screen-bar");
  await press("ArrowRight");
  await check('.screen-bar strong:text-is("gpt-6.1-terra")');
  await press("ArrowRight");
  await check('.screen-bar strong:text-is("gpt-6.2-sol")');
  assert.equal(query("detail"), "003/sol/01");
  await p
    .frameLocator(".stage iframe")
    .locator("canvas")
    .first()
    .waitFor({ timeout: 30000 });
  await p.screenshot({ path: "/tmp/rf-full.png" });
  await p.mouse.click(720, 430);
  assert.equal(
    await p.evaluate(() => document.activeElement.tagName),
    "IFRAME",
  );
  await press("ArrowRight");
  await check('.stage:fullscreen .screen-bar strong:text-is("gpt-6.3-astra")');
  await p.click('.screen-bar [aria-label="Next result"]');
  await check('.stage:fullscreen .screen-bar strong:text-is("gpt-6-luna")');
  await press("f");
  await p.waitForFunction(() => !document.fullscreenElement);
  await press("Escape");
  await check(".preset");
  await p.waitForSelector("dialog", { state: "detached", timeout: 15000 });
  await press("f");
  await check(".stage:fullscreen");
  await press("ArrowLeft");
  await check('.screen-bar strong:text-is("gpt-6.3-astra")');
  await p.click('.screen-bar [aria-label="Close result"]');
  await p.waitForFunction(
    () => !document.fullscreenElement && !document.querySelector("dialog"),
  );
  assert.equal(query("detail"), null);
  await press("f");
  await check(".stage:fullscreen");
  await p
    .frameLocator(".stage iframe")
    .locator("canvas")
    .first()
    .waitFor({ timeout: 30000 });
  await p.mouse.click(720, 430);
  await press("x");
  await p.waitForFunction(
    () => !document.fullscreenElement && !document.querySelector("dialog"),
    null,
    { timeout: 30000 },
  );
  assert.equal(query("family"), "gpt");
  assert.equal(await p.locator(".version").count(), 4);
  await p.getByRole("button", { name: "Blind", exact: true }).click();
  assert.equal(await p.locator(".version").count(), 0);
  await p.getByRole("button", { name: "Reveal", exact: true }).click();
  await press("l");
  assert.equal(query("grid"), "3×2");
  await press("g");
  await press("?");
  await check(".keys");
  await press("Escape");
  await p.waitForSelector("dialog", { state: "detached", timeout: 15000 });
  await p.selectOption("[aria-label=Grid]", "2×1");
  await press("g");
  await press("2");
  await check("dialog .stage");
  await press("ArrowRight");
  await check('dialog h2:text-is("gpt-6.2-sol")');
  assert.equal(query("page"), "2");
  await press("Escape");
  await p.waitForSelector("dialog", { state: "detached", timeout: 15000 });
  assert.equal(query("page"), "2");
  assert.deepEqual(errors, []);
  console.log(
    "GPT, layout, prompt persistence, keyboard, fullscreen navigation and focused iframe passed",
  );
} finally {
  await b.close();
}

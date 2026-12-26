import { browserArgs } from "./browser-args.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const site = process.argv[2] || "http://127.0.0.1:4285/";
const b = await chromium.launch({ args: browserArgs });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 920 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const get = (k) => new URL(p.url()).searchParams.get(k);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const ids = () =>
    p
      .locator(".grid article")
      .evaluateAll((cards) => cards.map((c) => c.dataset.id));
  await p.goto(site + "?prompt=011&family=gpt&grid=2×2");
  await p.waitForSelector(".poster");
  const regular = await ids();
  await click("Blind");
  assert.equal(get("blind"), "1");
  assert(get("mix"));
  assert.equal(await p.locator(".version").count(), 0);
  const order = await ids();
  assert.deepEqual([...order].sort(), [...regular].sort());
  await p.reload();
  await p.waitForSelector(".poster");
  assert.deepEqual(await ids(), order);
  await p.keyboard.press("1");
  await p.waitForSelector(".stage");
  assert.equal(get("detail"), "slot-1");
  assert(
    !(await p.locator("dialog").innerText()).toLowerCase().includes("gpt-"),
  );
  await p.keyboard.press("ArrowRight");
  assert.equal(get("detail"), "slot-2");
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog", { state: "detached" });
  await click("Reveal");
  assert.deepEqual(await ids(), order);
  assert.equal(await p.locator(".version").count(), 4);
  await p.selectOption("[aria-label='Sort by']", "Model capacity");
  assert.deepEqual(await ids(), regular);
  await p.keyboard.press("v");
  assert.equal(get("viewport"), "960");
  await click("Play all");
  await p.waitForFunction(
    () =>
      [...document.querySelectorAll(".art iframe")].filter(
        (f) => f.srcdoc.length > 1000,
      ).length === 4,
  );
  const ready = () =>
    Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        p
          .frameLocator(".art iframe")
          .nth(i)
          .locator("canvas,svg")
          .first()
          .waitFor({ state: "attached" }),
      ),
    );
  await ready();
  const sizes = () =>
    Promise.all(
      p
        .frames()
        .slice(1)
        .map((f) => f.evaluate(() => [innerWidth, innerHeight])),
    );
  assert.deepEqual(await sizes(), Array(4).fill([960, 540]));
  const previous = p.frames().slice(1);
  await click("Restart playing cards");
  await p.waitForFunction(
    () =>
      [...document.querySelectorAll(".art iframe")].filter(
        (f) => f.srcdoc.length > 1000,
      ).length === 4,
  );
  await ready();
  assert(previous.every((f) => f.isDetached()));
  await p.setViewportSize({ width: 1010, height: 740 });
  await p.waitForTimeout(200);
  assert.deepEqual(await sizes(), Array(4).fill([960, 540]));
  const fit = await p
    .locator(".art iframe")
    .first()
    .evaluate((el) =>
      Math.abs(el.getBoundingClientRect().width - el.parentElement.clientWidth),
    );
  assert(fit < 2);
  await click("Fixed viewport");
  assert.equal(get("viewport"), null);
  assert.equal(await p.locator(".art iframe").count(), 4);
  assert((await sizes()).every(([w]) => w < 960));
  await click("Stop all");
  assert.equal(await p.locator(".art iframe").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Blind order, reveal, anonymous viewer URLs, shared viewport, restart and responsive sizing passed.",
  );
} finally {
  await b.close();
}

import { chromium } from "playwright";
import assert from "node:assert/strict";
import { browserArgs } from "./browser-args.mjs";
const browser = await chromium.launch({ args: browserArgs });
const base = process.argv[2] || "http://127.0.0.1:4285/";
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tap = async (name) => button(name).tap();
  await page.goto(base + "?prompt=015&family=gpt");
  await tap("Fullscreen card 1");
  await page.waitForSelector(".stage.expanded");
  await page.frameLocator(".stage iframe").locator("canvas").first().waitFor();
  const f = await (
    await page.locator(".stage iframe").elementHandle()
  ).contentFrame();
  await f.evaluate(() => {
    window.received = [];
    for (const name of ["keydown", "keyup"])
      addEventListener(
        name,
        (e) => window.received.push(e.type + " " + e.code),
        true,
      );
  });
  await tap("Touch controls");
  const input = async (code) => {
    await tap("Send " + code);
    await f.waitForFunction(
      (code) => window.received.includes("keyup " + code),
      code,
    );
  };
  await input("ArrowRight");
  await input("Space");
  await tap("Use WASD keys");
  await tap("Send D");
  await tap("Send J");
  await tap("Change action keys");
  await page.getByLabel("Action key 4").selectOption("KeyR");
  await tap("Change action keys");
  await tap("Send R");
  await f.waitForFunction(() => window.received.includes("keyup KeyR"));
  const expected = ["ArrowRight", "Space", "KeyD", "KeyJ", "KeyR"].flatMap(
    (code) => ["keydown " + code, "keyup " + code],
  );
  assert.deepEqual(await f.evaluate(() => window.received), expected);
  const protocol = await page.context().newCDPSession(page);
  const positions = await Promise.all(
    ["Send D", "Send J"].map(async (k, i) => {
      const box = await button(k).boundingBox();
      return { id: i + 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
  const contacts = async (type, touchPoints) =>
    protocol.send("Input.dispatchTouchEvent", { type, touchPoints });
  await contacts("touchStart", [positions[0]]);
  await contacts("touchStart", positions);
  await f.waitForFunction(() => window.received.length === 12);
  assert.deepEqual(await f.evaluate(() => window.received.slice(-2)), [
    "keydown KeyD",
    "keydown KeyJ",
  ]);
  await contacts("touchCancel", []);
  await f.waitForFunction(() => window.received.length >= 14);
  assert.deepEqual((await f.evaluate(() => window.received.slice(-2))).sort(), [
    "keyup KeyD",
    "keyup KeyJ",
  ]);
  // Chromium refuses host-window resizing while its native fullscreen layer is active.
  await protocol.send("Emulation.setDeviceMetricsOverride", {
    width: 844,
    height: 390,
    deviceScaleFactor: 1,
    mobile: true,
    screenOrientation: { type: "landscapePrimary", angle: 90 },
  });
  await page.waitForFunction(() => innerWidth === 844 && innerHeight === 390);
  assert(
    await page.locator(".stage iframe").evaluate((el) => el.clientHeight > 200),
  );
  assert(
    await page
      .locator(".screen-bar")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await tap("Touch controls");
  assert.equal(await page.locator(".touchpad").count(), 0);
  await tap("Close result");
  await page.waitForSelector("dialog", { state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    "Touch arrows, WASD, mapped actions, simultaneous hold and cancel, rotation and exit passed.",
  );
} finally {
  await browser.close();
}

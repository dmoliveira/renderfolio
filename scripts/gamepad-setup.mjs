import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { controllerPage } from "./gamepad-harness.mjs";
const engine = { chromium, firefox, webkit }[process.argv[3] || "chromium"];
const browser = await engine.launch({
  args: engine === chromium ? [...browserArgs, "--mute-audio"] : [],
});
const base = process.argv[2] || "http://127.0.0.1:4285/";
try {
  const {
    page: p,
    button,
    send,
    tap,
    monitor,
    errors,
  } = await controllerPage(browser, base);
  const click = (n) => button(n).click();
  const panel = p.locator(".controller-panel:popover-open");
  const ready = () => p.waitForSelector(".stage .experiment.controlled");
  const shown = async (sel) => {
    await panel.waitFor();
    await panel.locator(sel).first().waitFor();
  };
  const detail = () => new URL(p.url()).searchParams.get("detail");
  const log = (f, event, code) =>
    f.waitForFunction(
      ([event, code]) =>
        window.events.some((e) => e[0] === event && e[1] === code),
      [event, code],
    );
  const clear = (f) => f.evaluate(() => (window.events = []));
  const keyCount = (f) =>
    f.evaluate(
      () => window.events.filter((e) => e[0].startsWith("key")).length,
    );

  await p.goto(base + "?prompt=015&family=gpt&browse=games");
  await p.waitForSelector('article[data-pad-target][data-id="015/luna/01"]');
  await tap(8, 5);
  await p.waitForFunction(
    () => new URLSearchParams(location.search).get("prompt") !== "015",
  );
  assert.equal(new URL(p.url()).searchParams.get("browse"), "games");
  await p.waitForSelector("article[data-pad-target]");
  await tap(8, 4);
  await p.waitForSelector('article[data-pad-target][data-id="015/luna/01"]');
  await tap(8, 15);
  await p.waitForSelector('article[data-pad-target][data-id="015/terra/01"]');
  await tap(8, 13);
  await p.waitForSelector(".stage.expanded");
  await ready();
  assert.equal(detail(), "015/terra/01");
  await tap(8, 13);
  await p.waitForSelector(".stage:not(.expanded)");
  await ready();
  await tap(8, 9);
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.waitForSelector('article[data-pad-target][data-id="015/terra/01"]');
  await p.waitForFunction(() => document.hasFocus());
  await tap(8, 14);
  await p.waitForSelector('article[data-pad-target][data-id="015/luna/01"]');
  await tap(0);
  assert.equal(
    detail(),
    null,
    "A face button alone should not open the viewer",
  );
  await tap(8, 0);
  await ready();
  assert.equal(detail(), "015/luna/01");
  const f = await monitor(p.locator(".stage iframe"));
  await tap(9);
  await shown(".pad-status");
  await p.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  await ready();
  assert.equal(detail(), "015/luna/01");
  await click("Controller settings");
  await shown(".pad-status");
  await clear(f);
  await send([0, 14]);
  await click("Done");
  await send([0, 14], undefined, 1, 5);
  await send();
  await ready();
  assert.equal(await keyCount(f), 0, "A held test button escaped the guide");
  await tap(2);
  await log(f, "keyup", "KeyJ");
  console.log(
    "Game browsing, fullscreen, focus restoration, launch, dismissal and held test buttons passed",
  );

  // The Pro 2 USB report has a hat and two trigger axes. OS button 9 is
  // the right trigger, so treating it as Start would open the guide.
  await p.evaluate(() => {
    const pad = window.device(1, "");
    pad.id = "8BitDo Pro 2 (Vendor: 2dc8 Product: 6006)";
    pad.buttons.length = 16;
    pad.axes = Array(10).fill(0);
    window.pads[1] = pad;
  });
  const usb = (buttons = [], hat = 15, ry = 0) =>
    send(buttons, [
      0,
      0,
      0,
      -1,
      -1,
      ry,
      0,
      0,
      0,
      Math.fround((2 * hat) / 7 - 1),
    ]);
  await usb();
  await ready();
  await clear(f);
  const compass = [
    "Up",
    "Up Right",
    "Right",
    "Right Down",
    "Down",
    "Down Left",
    "Left",
    "Up Left",
  ];
  for (const [i, direction] of compass.entries()) {
    await clear(f);
    await usb([], i);
    await usb();
    const actions = await f.evaluate(() =>
      window.events
        .filter((e) => e[0] === "keydown")
        .map((e) => e[1])
        .sort(),
    );
    assert.deepEqual(
      actions,
      direction
        .split(" ")
        .map((k) => "Arrow" + k)
        .sort(),
    );
  }
  await usb([1, 4, 0]);
  await usb();
  for (const code of ["Space", "KeyJ", "KeyE"]) await log(f, "keyup", code);
  await usb([9], 15, -1);
  await usb();
  await f.waitForFunction(() =>
    window.events.some((e) => e[0] === "pointerup"),
  );
  assert.equal(await panel.count(), 0);
  await usb([11]);
  await usb();
  await shown(".pad-status");
  await panel.getByText("8BitDo Pro 2", { exact: true }).waitFor();
  assert.equal(await panel.getByText(/Custom layout/).count(), 0);
  await click("Done");
  await ready();
  await clear(f);
  await usb([1]);
  await log(f, "keydown", "Space");
  await click("Touch controls");
  await log(f, "keyup", "Space");
  await clear(f);
  await usb([1, 11], 6);
  await usb();
  await usb([4], 4);
  assert.equal(await keyCount(f), 0);
  assert.equal(await panel.count(), 0);
  await click("Send J");
  await log(f, "keyup", "KeyJ");
  await click("Controller settings");
  await click("Use controller");
  await usb();
  await ready();
  assert.equal(await p.locator(".touchpad").count(), 0);
  await usb([1]);
  await usb();
  await log(f, "keyup", "Space");
  await p.evaluate(() => (window.pads[1] = window.device(1, "standard")));
  await send();
  await ready();
  console.log(
    "Pro 2 USB directions, face buttons, triggers, Start and touch handoff passed",
  );

  // A second, nonstandard device swaps the face buttons and uses an inverted
  // right stick beyond a resting trigger. Learn its buttons, D-pad and axes.
  const rest = [0, 0, -1, 0, 0, 0, 0, 0];
  const raw = (pressed = [], axes = rest) => send(pressed, axes, 2);
  const tilt = async (i, amount) => {
    const axes = [...rest];
    axes[i] = amount;
    await raw([], axes);
    await raw();
  };
  const rawTap = async (i) => {
    await raw([i]);
    await raw();
  };
  const customize = () => panel.locator("summary").click();
  const match = async () => {
    await customize();
    await click("Match buttons");
    await shown(".pad-learning");
    await raw();
  };
  await p.evaluate((axes) => {
    window.pads[2] = window.device(2, "");
    window.pads[2].axes = axes;
  }, rest);
  await click("Controller settings");
  await p.getByLabel("Choose controller").selectOption("2");
  await panel.getByText(/Custom layout/).waitFor();
  await match();
  await rawTap(1);
  await rawTap(1);
  await panel.getByText(/input is in use/).waitFor();
  for (const i of [0, 3, 2]) await rawTap(i);
  for (const [axis, sign] of [
    [7, -1],
    [7, 1],
    [6, -1],
    [6, 1],
  ])
    await tilt(axis, sign);
  for (const i of [4, 5, 8, 9]) await rawTap(i);
  await tilt(2, 1);
  await rawTap(7);
  for (const [axis, sign] of [
    [0, 1],
    [1, 1],
    [4, 1],
    [5, -1],
  ])
    await tilt(axis, sign);
  await shown(".pad-bindings");
  await click("Done");
  await ready();
  await clear(f);
  await tap(0);
  assert.equal(await keyCount(f), 0, "Unselected device sent moves");
  await rawTap(1);
  await log(f, "keyup", "Space");
  await tilt(6, -1);
  await log(f, "keyup", "ArrowLeft");
  await tilt(0, 1);
  await log(f, "keyup", "ArrowRight");
  await tilt(5, -1);
  await p.waitForSelector(".stage .experiment.aiming");
  assert(
    await p
      .locator(".stage .experiment")
      .evaluate(
        (el) =>
          parseFloat(el.style.getPropertyValue("--cursor-y")) >
          el.clientHeight / 2,
      ),
  );
  console.log(
    "Swapped face buttons, D-pad axes, raw triggers, inverted right stick and device isolation passed",
  );

  await p.setViewportSize({ width: 375, height: 750 });
  await p
    .locator(".tools > button")
    .filter({ hasText: "Fullscreen" })
    .first()
    .click();
  await p.waitForSelector(".stage.expanded");
  await ready();
  await rawTap(9);
  await shown(".pad-status span");
  await shown(".pad-bindings kbd");
  assert.equal(await p.getByLabel("Choose controller").inputValue(), "2");
  assert(
    await panel.evaluate(
      (el) =>
        el.offsetWidth <= innerWidth &&
        el.offsetHeight <= innerHeight &&
        el.querySelector(".controller-body").scrollWidth <=
          el.querySelector(".controller-body").clientWidth + 1,
    ),
  );
  await click("Done");
  await ready();
  await raw([8, 9]);
  await raw();
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.setViewportSize({ width: 1400, height: 950 });
  console.log(
    "Controller guide on a narrow fullscreen result and exit chord passed",
  );

  await p.goto(base + "?prompt=015&family=gpt&blind=1");
  await p.waitForSelector(".controller-toggle.connected");
  await click("Controller settings");
  await shown(".pad-bindings");
  assert.doesNotMatch(
    await panel.innerText(),
    /luna|terra|sol\b|astra|openai/i,
  );
  await click("Open game");
  await ready();
  assert.match(detail(), /^slot-/);
  await p.evaluate((axes) => {
    window.pads[2] = window.device(2, "");
    window.pads[2].axes = axes;
  }, rest);
  await click("Controller settings");
  await p.getByLabel("Choose controller").selectOption("2");
  await click("Done");
  await ready();
  const other = await monitor(p.locator(".stage iframe"));
  await rawTap(1);
  await log(other, "keyup", "Space");
  await click("Controller settings");
  await customize();
  await click("Reset device");
  await click("Done");
  await ready();
  await clear(other);
  await rawTap(1);
  await log(other, "keyup", "KeyE");
  await click("Controller settings");
  await match();
  await rawTap(1);
  await click("Finish");
  await shown(".pad-bindings");
  await customize();
  await panel.getByText("Buttons matched").waitFor();
  await click("Match buttons");
  await shown(".pad-learning");
  await raw();
  await rawTap(1);
  await p.evaluate(() => (window.pads[2] = null));
  await shown(".pad-bindings");
  assert.equal(await panel.locator(".pad-learning").count(), 0);
  console.log(
    "Blind mode, saved calibration, reset and disconnect during setup passed",
  );

  await p.addInitScript(() => {
    if (window !== top) return;
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        window.reads = (window.reads || 0) + 1;
        throw new DOMException("Unavailable", "SecurityError");
      },
    });
  });
  await p.goto(base + "?prompt=011");
  await p.waitForSelector("article");
  assert.equal(await p.evaluate(() => window.reads || 0), 0);
  await p.goto(base + "?prompt=015&detail=015/luna/01");
  await p.waitForSelector(".stage iframe[data-loaded]");
  await click("Controller settings");
  await panel.getByText("Gamepad API unavailable").waitFor();
  await p.getByRole("checkbox", { name: "Enable", exact: true }).uncheck();
  await panel.getByText("Controller off").waitFor();
  const off = await p.evaluate(() => window.reads);
  await p.waitForTimeout(410);
  assert.equal(await p.evaluate(() => window.reads), off);
  await click("Done");
  const original = await monitor(p.locator(".stage iframe"));
  await p.locator(".stage iframe").focus();
  await p.keyboard.press("j");
  await log(original, "keyup", "KeyJ");
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "Unavailable API, opt out and normal keyboard passed",
  );
} finally {
  await browser.close();
}

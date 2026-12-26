import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { controllerPage } from "./gamepad-harness.mjs";

const engine = { chromium, firefox, webkit }[process.argv[3] || "chromium"];
const browser = await engine.launch({
  args: engine === chromium ? [...browserArgs, "--mute-audio"] : [],
});
const site = process.argv[2] || "http://127.0.0.1:4285/";
try {
  const {
    page: p,
    button,
    send,
    tap,
    monitor,
    view,
    errors,
  } = await controllerPage(browser, site);
  const click = (n) => button(n).click();
  const panel = p.locator(".controller-panel:popover-open");
  const keys = (f) =>
    f.evaluate(() =>
      window.events
        .filter((e) => e[0].startsWith("key"))
        .map(([t, c]) => [t, c]),
    );
  const logged = (f, type, key) =>
    f.waitForFunction(
      ([type, key]) =>
        window.events.some((e) => e[0] === type && (!key || e[1] === key)),
      [type, key],
    );
  const clear = (f) => f.evaluate(() => (window.events = []));
  const controlled = () => p.waitForSelector(".experiment.controlled");
  const release = () => send();
  const padSetup = async () => {
    await click("Controller settings");
    await panel.getByText("Customize controls").click();
  };
  const read = (p) => new URL(p.url()).searchParams;
  let f = await view("015/luna/01");
  const detail = p.url();
  await send([], [0.14, 0.01, 0, 0.06]);
  assert.deepEqual(await keys(f), []);
  await send([0, 2, 15], [0.94, 0, 0, 0]);
  await logged(f, "keydown", "KeyJ");
  await send([0], [0.9, 0, 0, 0]);
  await send([1]);
  await release();
  await logged(f, "keyup", "KeyE");
  const list = await keys(f);
  for (const code of ["ArrowRight", "Space", "KeyJ", "KeyE"]) {
    assert.deepEqual(
      list.filter(([, c]) => c === code),
      [
        ["keydown", code],
        ["keyup", code],
      ],
    );
  }
  assert.equal(p.url(), detail);
  await clear(f);
  await send([14, 2]);
  await logged(f, "keydown", "KeyJ");
  await p.evaluate(() => {
    window.saved = window.pads[1];
    window.pads[1] = null;
  });
  await logged(f, "keyup", "KeyJ");
  await logged(f, "keyup", "ArrowLeft");
  await p.waitForSelector(".controller-toggle:not(.connected)");
  await p.evaluate(() => {
    window.pads[1] = window.saved;
  });
  await p.waitForSelector(".controller-toggle.connected");
  await clear(f);
  await send([14, 2]);
  assert.deepEqual(await keys(f), []);
  await release();
  await controlled();
  await tap(9);
  await panel.waitFor();
  await send([0, 12]);
  assert((await panel.locator(".pad-diagram .on").count()) >= 2);
  assert.deepEqual(await keys(f), []);
  await release();
  await tap(9);
  await panel.waitFor({ state: "hidden" });
  await controlled();
  console.log(
    "Held and simultaneous inputs, drift, reconnect, neutral guard and live tester passed",
  );

  await padSetup();
  await p.getByLabel("Button labels").selectOption("ABXY");
  await p.getByLabel("A · Bottom", { exact: true }).selectOption("KeyX");
  await p.getByLabel("Movement", { exact: true }).selectOption("wasd");
  await click("Done");
  await controlled();
  await tap(0, 15);
  await logged(f, "keyup", "KeyX");
  await logged(f, "keyup", "KeyD");
  assert.equal(p.url(), detail);
  await p.reload({ waitUntil: "domcontentloaded" });
  await controlled();
  await padSetup();
  assert.equal(
    await p.getByLabel("A · Bottom", { exact: true }).inputValue(),
    "KeyX",
  );
  await click("Reset game");
  await click("Done");
  await controlled();
  f = await monitor(p.locator(".stage iframe"));
  await tap(0, 15);
  await logged(f, "keyup", "Space");
  await logged(f, "keyup", "ArrowRight");
  await tap(8, 15);
  await p.waitForFunction(() => location.search.includes("terra"));
  await controlled();
  await release();
  f = await monitor(p.locator(".stage iframe"));
  await send([], undefined, 1, 4);
  assert.deepEqual(await keys(f), []);
  await Promise.all([
    p.waitForEvent("framedetached", { predicate: (frame) => frame === f }),
    tap(8, 12),
  ]);
  assert(f.isDetached(), "restart should create a fresh frame");
  await controlled();
  await tap(8, 9);
  await p.waitForSelector("dialog", { state: "detached" });
  console.log(
    "Per-run controls, labels, persistence, reset and Select chords passed",
  );

  await p.goto(site + "?prompt=015&grid=2×1&family=gpt");
  await click("Play all");
  await p.waitForFunction(
    () => document.querySelectorAll("article iframe[data-loaded]").length === 2,
  );
  const frames = await Promise.all(
    [0, 1].map((i) => monitor(p.locator("article iframe").nth(i))),
  );
  await p.locator("article iframe").nth(1).focus();
  await p.waitForSelector('article[data-slot="1"] .controlled');
  await tap(0);
  await logged(frames[1], "keyup", "Space");
  assert.deepEqual(await keys(frames[0]), []);
  await send([15]);
  await logged(frames[1], "keydown", "ArrowRight");
  await p.locator("article iframe").first().focus();
  await release();
  await logged(frames[1], "keyup", "ArrowRight");
  await p.waitForSelector('article[data-slot="0"] .controlled');
  await tap(0);
  await logged(frames[0], "keyup", "Space");
  await click("Controller settings");
  await panel.waitFor();
  await p.getByRole("checkbox", { name: "Enable", exact: true }).uncheck();
  await click("Done");
  await clear(frames[0]);
  await tap(2);
  assert.deepEqual(await keys(frames[0]), []);
  await click("Controller settings");
  await p.getByRole("checkbox", { name: "Enable", exact: true }).check();
  await click("Done");
  await controlled();
  await click("Stop all");
  console.log(
    "Multiple live cards route to only one game, releases on switching, opt-out passed",
  );

  f = await view("553/terra/01");
  await send([], [0, -1, 0, 1]);
  await logged(f, "keydown", "KeyW");
  await logged(f, "keydown", "ArrowDown");
  assert.equal(await f.locator("button.held").count(), 2);
  await release();
  await logged(f, "keyup", "ArrowDown");
  assert.equal(await f.locator("button.held").count(), 0);
  f = await view("075/terra/01");
  await send([15]);
  await f.waitForSelector("#right.pressed");
  await release();
  await f.waitForSelector("#right:not(.pressed)");
  await tap(0);
  await logged(f, "pointerdown", "act");
  f = await view("544/luna/01");
  await send([0]);
  await f.waitForSelector("#mag.active");
  await send([0, 1]);
  await logged(f, "keydown", "Space");
  assert(
    await f.evaluate(() => window.events.some((e) => e[1] === "Space" && e[4])),
  );
  await release();
  await f.waitForSelector("#mag:not(.active)");
  assert.equal(read(p).get("detail"), "544/luna/01");
  console.log(
    "Original wheel, on-screen movement, magnet and simultaneous release controls responded",
  );

  for (const [model, meter] of [
    ["astra", "#amount"],
    ["terra", "#inkValue"],
    ["sol", "#percent"],
    ["luna", "#inkvalue"],
  ]) {
    f = await view("066/" + model + "/01");
    const ink = () => f.locator(meter).textContent();
    const before = await ink();
    await send([0]);
    await send([0], [0.76, 0, 0, 0], 1, 12);
    await release();
    await logged(f, "pointerup");
    await f.waitForFunction(
      ([q, old]) => document.querySelector(q).textContent !== old,
      [meter, before],
    );
    await tap(2);
    await f.waitForFunction(
      ([q, old]) => document.querySelector(q).textContent === old,
      [meter, before],
    );
    console.log(model, "Gravity Painter draw, drag and undo passed");
  }
  await p.goto(site + "?prompt=011&family=gpt");
  await p.waitForSelector("article");
  assert.equal(await button("Controller settings").count(), 0);
  await tap(0);
  assert.equal(await p.locator("iframe").count(), 0);
  assert.deepEqual(errors, []);
  console.log(engine.name(), "Gamepad checks passed");
} finally {
  await browser.close();
}

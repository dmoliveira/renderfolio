// Simulate browser-reported positions, without modifying any submission.
// The replacement Gamepad API exists in the gallery page only.
import assert from "node:assert/strict";
export async function controllerPage(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 950 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.substring(0, 160)));
  page.setDefaultTimeout(12000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1" });
    if (window !== top) return;
    const device = (index, mapping) => ({
      id: "8BitDo test " + index,
      index,
      connected: true,
      mapping,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })),
    });
    window.pads = [null, device(1, "standard")];
    window.device = device;
    window.inputs = (pressed = [], axes = [0, 0, 0, 0], index = 1) => {
      const g = window.pads[index];
      g.buttons.forEach((b, i) => {
        b.pressed = pressed.includes(i);
        b.value = +b.pressed;
      });
      g.axes = axes;
    };
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => window.pads,
    });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const send = async (
    pressed = [],
    axes = [0, 0, 0, 0],
    index = 1,
    frames = 3,
  ) => {
    await page.evaluate(
      async ({ pressed, axes, index, frames }) => {
        window.inputs(pressed, axes, index);
        for (let i = 0; i < frames; i++)
          await new Promise(requestAnimationFrame);
      },
      { pressed, axes, index, frames },
    );
  };
  const tap = async (...buttons) => {
    await send(buttons);
    await send();
  };
  const monitor = async (locator) => {
    await locator.waitFor({ state: "attached" });
    const f = await (await locator.elementHandle()).contentFrame();
    assert.equal(await locator.getAttribute("sandbox"), "allow-scripts");
    await f.evaluate(() => {
      window.events = [];
      for (const type of [
        "keydown",
        "keyup",
        "pointerdown",
        "pointerup",
        "pointercancel",
        "click",
        "wheel",
        "lostpointercapture",
      ]) {
        addEventListener(
          type,
          (e) =>
            window.events.push([
              e.type,
              e.code ?? e.target.id ?? "",
              e.key,
              e.repeat,
              e.shiftKey,
            ]),
          true,
        );
      }
    });
    return f;
  };
  async function view(id, incomplete = false) {
    await page.goto(base + "?prompt=" + id.split("/")[0] + "&detail=" + id, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector(".controller-toggle.connected");
    const f = await monitor(page.locator(".stage iframe[data-loaded]"));
    if (!incomplete)
      await page.waitForSelector(".stage .experiment.controlled");
    return f;
  }
  return { page, errors, button, send, tap, monitor, view };
}

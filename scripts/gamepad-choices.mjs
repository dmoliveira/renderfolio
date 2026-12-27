// Exercise actual game state through the viewer's simulated 8BitDo inputs.
// The archived model output is never changed.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { controllerPage } from "./gamepad-harness.mjs";

const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const { view, tap, errors } = await controllerPage(browser, base);
  for (const [model, selector] of [
    ["luna", "#time"],
    ["terra", "#time"],
    ["sol", "#seconds"],
  ]) {
    for (let choice = 0; choice < 3; choice++) {
      const frame = await view(`110/${model}/01`);
      if (model === "luna" && choice === 2) {
        await tap(0);
        await tap(1);
      }
      assert(await frame.locator(".actions > button").nth(choice).isEnabled());
      const before = await frame.locator(selector).textContent();
      await tap(choice);
      await frame.waitForFunction(
        ([target, value]) =>
          document.querySelector(target)?.textContent !== value,
        [selector, before],
      );
    }
    console.log(model, "all three controller choices changed game state");
  }
  const frame = await view("110/astra/01");
  let before = await frame.locator("#time").textContent();
  await tap(1);
  await frame.waitForFunction(
    (value) => document.querySelector("#time").textContent !== value,
    before,
  );
  before = await frame.locator("#time").textContent();
  await tap(0);
  await frame.waitForFunction(
    (value) => document.querySelector("#time").textContent !== value,
    before,
  );
  // The first signal may miss; a second hit is guaranteed by the practice assist.
  if (await frame.locator("#hit").isEnabled()) await tap(0);
  await frame.getByText("The fork at dusk", { exact: true }).waitFor();
  assert(await frame.locator("#slow").isEnabled());
  await tap(1);
  await frame
    .getByText("The fork at dusk", { exact: true })
    .waitFor({ state: "hidden" });
  assert.equal(errors.length, 0, errors.join(", "));
  console.log("astra hit, slow, and route choice changed game state");
} finally {
  await browser.close();
}

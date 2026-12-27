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
  const { view, tap, send, errors } = await controllerPage(browser, base);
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
  console.log("astra hit, slow, and route choice changed game state");
  const shadow = await view("111/luna/01");
  assert(await shadow.locator("#undo").isDisabled());
  await send([15], undefined, 1, 25);
  await send();
  await shadow.locator("#undo:enabled").waitFor();
  await tap(1);
  await shadow.locator("#undo:disabled").waitFor();
  const shadowRetry = await view("111/sol/01");
  assert(await shadowRetry.locator("#undo").isDisabled());
  await send([15], undefined, 1, 25);
  await send();
  await shadowRetry.locator("#undo:enabled").waitFor();
  await tap(1);
  await shadowRetry.locator("#undo:disabled").waitFor();
  console.log("shadow-puzzle movement and undo changed game state");
  const creature = await view("112/luna/01");
  await tap(1);
  await creature.getByText("REPLAY", { exact: true }).first().waitFor();
  await tap(2);
  await creature.getByText("PAUSED", { exact: true }).first().waitFor();
  const meadow = await view("112/terra/01");
  await tap(1);
  await meadow.getByText("TEST IN PROGRESS", { exact: true }).waitFor();
  const morph = await view("112/sol/01");
  await tap(1);
  await morph.locator("#playback").waitFor({ state: "visible" });
  const arena = await view("112/astra/01");
  await tap(1);
  await arena.getByText("TRIAL LIVE", { exact: true }).waitFor();
  await tap(1);
  await arena.getByText("PAUSED", { exact: true }).waitFor();
  console.log("creature trials and replay controls changed game state");
  const council = await view("113/luna/01");
  const councilTurn = await council.locator("#turn").textContent();
  await tap(1);
  await council.waitForFunction(
    (value) => document.querySelector("#turn").textContent !== value,
    councilTurn,
  );
  const sharing = await view("113/terra/01");
  for (let choice = 0; choice < 4; choice++) {
    const turn = await sharing.locator("#turn").textContent();
    assert(await sharing.locator(".actions > button").nth(choice).isEnabled());
    await tap(choice);
    await sharing.waitForFunction(
      (value) => document.querySelector("#turn").textContent !== value,
      turn,
    );
  }
  const commons = await view("113/sol/01");
  for (let choice = 0; choice < 3; choice++) {
    const turn = await commons.locator("#count").textContent();
    await tap(choice);
    await commons.waitForFunction(
      (value) => document.querySelector("#count").textContent !== value,
      turn,
    );
  }
  const planet = await view("113/astra/01");
  const cycle = await planet.locator("#turn").textContent();
  await tap(1);
  await planet.waitForFunction(
    (value) => document.querySelector("#turn").textContent !== value,
    cycle,
  );
  console.log("resource actions and trade advanced the turn");
  const rewind = await view("114/luna/01");
  await send([15], undefined, 1, 25);
  await send();
  await rewind.locator("#rewind:enabled").waitFor();
  await tap(1);
  await rewind
    .getByText("Rewound. Your echo is replaying.", { exact: true })
    .waitFor();
  await tap(2);
  await rewind.getByText("Recording cleared.", { exact: true }).waitFor();
  const chronos = await view("114/terra/01");
  await send([15], undefined, 1, 25);
  await send();
  await tap(1);
  await chronos.getByText("ACTIVE", { exact: true }).waitFor();
  await tap(2);
  await chronos.getByText("NONE", { exact: true }).waitFor();
  const relay = await view("114/sol/01");
  await send([15], undefined, 1, 25);
  await send();
  await tap(1);
  await relay.getByText("1 / 2", { exact: true }).waitFor();
  await tap(2);
  await relay.getByText("0 / 2", { exact: true }).waitFor();
  const reactor = await view("114/astra/01");
  await send([15], undefined, 1, 25);
  await send();
  await tap(1);
  await reactor
    .locator(".label strong")
    .getByText("02", { exact: true })
    .waitFor();
  await tap(2);
  await reactor
    .locator(".label strong")
    .getByText("01", { exact: true })
    .waitFor();
  assert.equal(errors.length, 0, errors.join(", "));
  console.log("time-rewind and clearing recording changed game state");
} finally {
  await browser.close();
}

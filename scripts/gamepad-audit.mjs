// Local-only sweep of every saved game. It never calls a generator or writes
// the archive. A delivered event is not a claim that a game can be completed.
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { controllerPage } from "./gamepad-harness.mjs";
import { isGame, profile, directions } from "../src/gamepad/profiles.ts";
import assert from "node:assert/strict";
import fs from "node:fs";

const base = process.argv[2] || "http://127.0.0.1:4285/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
const ids = new Set(catalog.prompts.filter(isGame).map((p) => p.id));
const rows = catalog.runs.filter(
  (r) =>
    ids.has(r.prompt) &&
    !r.missing &&
    !r.test?.errors &&
    (!process.argv[3] || r.id.match(process.argv[3])),
);
assert(rows.length);
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
const failed = [];
let passed = 0,
  skipped = 0,
  delivered = 0,
  unlocked = 0;
try {
  const { view, send, errors, page, button } = await controllerPage(
    browser,
    base,
  );
  // Exercise gated actions in a real game state. Use normal clicks to
  // open help, enable audio, or create history. Never edit the submission.
  const selector = (code) => {
    const choice = /^#choice([1-4])$/.exec(code);
    return choice
      ? `.actions > button:nth-of-type(${choice[1]})`
      : "button" + code;
  };
  async function unlock(f, r, code) {
    const click = (selector) =>
      f.locator(selector).first().click({ timeout: 2200 });
    if (r.prompt === "066" && (code === "#go" || code === "#undo")) {
      await click("#reset");
      await send([0]);
      await send([0], [0.7, 0, 0, 0], 1, 9);
      await send();
    }
    if (r.id === "067/astra/01" && code === "#ok") await click("#help");
    if (r.id === "068/luna/01" && code === "#ping") await click("#sound");
    if (r.id === "069/terra/01" && code === "#undo")
      await click(".age:not(.active)");
    if (r.id === "069/luna/01" && (code === "#undo" || code === "#redo")) {
      const slider = f.locator("#age");
      const value = Number(await slider.inputValue());
      await slider.focus();
      await page.keyboard.press(value === 2 ? "ArrowLeft" : "ArrowRight");
      if (code === "#redo") await click("#undo");
    }
    if (r.prompt === "071" && code === "#undo") {
      if (await f.locator("#edit").isVisible()) await click("#edit");
      if (await f.locator("#clear").isVisible()) await click("#clear");
    }
    await f.waitForSelector(selector(code) + ":enabled", { timeout: 4000 });
  }
  for (const r of rows) {
    const cfg = profile(r);
    try {
      const f = await view(r.id, !!cfg.incomplete);
      if (cfg.incomplete) {
        const raw = JSON.parse(
          fs.readFileSync("public/runs/" + r.id + "/source.json", "utf8"),
        );
        assert.equal(typeof raw, "string");
        assert(raw.includes("<script>") && !raw.includes("</script>"));
        await button("Controller settings").click();
        await page.getByText(/saved script ends early/).waitFor();
        await send([15, 0]);
        assert.deepEqual(await f.evaluate(() => window.events), []);
        console.log("Incomplete source", r.id);
        skipped++;
        continue;
      }
      const motion = directions[cfg.motion];
      // Exercise every mapped D-pad direction and every face binding.
      const checks = [
        ...motion.map((code, i) => [12 + i, code]),
        ...cfg.buttons.map(([code], i) => [i, code]),
      ];
      const before = delivered;
      for (const [index, code] of checks) {
        if (!code) continue;
        if (code.startsWith("#")) {
          assert(
            (await f.locator(selector(code)).count()) > 0,
            "Missing on-screen button " + code,
          );
          const target = f.locator(selector(code)).first();
          if (!(await target.isVisible()) || !(await target.isEnabled())) {
            await unlock(f, r, code);
            unlocked++;
          }
        }
        await f.evaluate(() => (window.events = []));
        await send([index], undefined, 1, 2);
        await send([], undefined, 1, 2);
        const events = await f.evaluate(() => window.events);
        if (code.startsWith("Wheel"))
          assert(events.some((e) => e[0] === "wheel"));
        else if (code === "Click" || code.startsWith("#")) {
          assert(
            events.some(
              (e) =>
                e[0] === "pointerdown" &&
                (code === "Click" ||
                  code.startsWith("#choice") ||
                  "#" + e[1] === code),
            ),
            "No press " + code,
          );
          assert(
            events.some((e) => e[0] === "pointerup"),
            "No release " + code,
          );
        } else {
          assert(
            events.some((e) => e[0] === "keydown" && e[1] === code),
            "No keydown " + code,
          );
          assert(
            events.some((e) => e[0] === "keyup" && e[1] === code),
            "No keyup " + code,
          );
        }
        delivered++;
      }
      assert(delivered > before, "No testable controls");
      assert.equal(errors.length, 0, errors.join(", "));
      passed++;
      if (!(passed % 10)) console.log("Checked", passed, r.id);
    } catch (e) {
      failed.push(r.id);
      console.log("FAIL", r.id, e.message.slice(0, 190), errors.slice(0, 2));
    } finally {
      errors.length = 0;
    }
  }
  console.log({
    total: rows.length,
    prompts: new Set(rows.map((r) => r.prompt)).size,
    passed,
    skipped,
    delivered,
    unlocked,
    failed,
  });
  assert.equal(failed.length, 0);
} finally {
  await browser.close();
}

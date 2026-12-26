// Lightweight, cross-engine checks for navigation and replay without WebGL.
import { firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.argv[2] || "http://127.0.0.1:4285/";
const requested = process.argv[3];
for (const engine of [webkit, firefox]) {
  if (requested && requested !== engine.name()) continue;
  const browser = await engine.launch();
  try {
    const small = engine === webkit;
    const p = await browser.newPage({
      viewport: small
        ? { width: 390, height: 844 }
        : { width: 1366, height: 860 },
      hasTouch: small,
      isMobile: small,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const rows = () =>
      p
        .locator(".grid article")
        .evaluateAll((cards) =>
          cards
            .sort((a, b) => a.dataset.slot - b.dataset.slot)
            .map((c) => c.dataset.id),
        );
    const overflow = async () =>
      assert(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      );
    await p.goto(base + "?prompt=011&family=gpt");
    await p.waitForSelector(".poster");
    await overflow();
    console.log(engine.name(), browser.version(), "loaded");
    if (small) {
      await click("All sections");
      await p
        .locator("#site-sections .jump-item")
        .filter({ hasText: "Prompts" })
        .click();
      await p.waitForSelector(".prompt-shelf");
      await overflow();
      await p.goBack();
      await p.waitForSelector(".poster");
    }
    await click("Appearance");
    await click("Bloom");
    await click("Close appearance");
    await p.reload();
    await p.waitForSelector('[data-palette="bloom"] .grid');
    await click("Choose layout visually");
    await click("Use 2×2 layout");
    await click("Move card 1");
    await click("Move card 2");
    assert.equal((await rows())[0], "011/terra/01");
    await click("Quick preview 1");
    await click("Next preview");
    assert.equal(
      await p.locator(".peek-tools strong").textContent(),
      "gpt-6-luna",
    );
    await click("Play result");
    await p
      .frameLocator("dialog iframe")
      .locator("canvas,svg")
      .first()
      .waitFor({ state: "attached" });
    await click("Restart result");
    await p
      .frameLocator("dialog iframe")
      .locator("canvas,svg")
      .first()
      .waitFor({ state: "attached" });
    await click("Close");
    await p.waitForSelector("dialog", { state: "detached" });
    await overflow();
    await click("Blind");
    await click("Move card 2");
    await click("Move card 4");
    const arranged = await rows();
    await click("Reveal");
    assert.deepEqual(await rows(), arranged);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "navigation, appearance, layout, move, preview, restart, close and reveal passed.",
    );
  } finally {
    await browser.close();
  }
}

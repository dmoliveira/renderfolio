// Regression: a focused editor's ARIA slider needs both horizontal arrows.
// A normal non-game canvas must retain the viewer shortcuts.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4184/";
const browser = await chromium.launch({ args: browserArgs });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
  });
  page.setDefaultTimeout(60000);
  const id = "323/terra/01";
  const query = new URLSearchParams({
    prompt: "323",
    iteration: "Run 1",
    family: "gpt",
    grid: "2×2",
    detail: id,
  });
  await page.goto(base + "?" + query);
  const view = page.frameLocator(".stage iframe");
  const slider = view.getByRole("slider", { name: "Comparison position" });
  const detail = () => new URL(page.url()).searchParams.get("detail");
  const press = (key) => page.keyboard.press(key);
  await slider.waitFor();
  const strength = view.locator("#strength");
  await strength.press("ArrowRight");
  assert.equal(await strength.inputValue(), "56");
  await strength.press("ArrowLeft");
  assert.equal(await strength.inputValue(), "55");
  await slider.focus();
  assert.equal(await slider.getAttribute("aria-valuenow"), "50");
  for (const [key, expected] of [
    ["ArrowRight", "52"],
    ["ArrowLeft", "50"],
  ]) {
    await press(key);
    await page.waitForFunction(
      (start) =>
        new URL(location.href).searchParams.get("detail") !== start ||
        document.activeElement?.tagName === "IFRAME",
      id,
    );
    const value = await slider
      .getAttribute("aria-valuenow", { timeout: 4000 })
      .catch(() => null);
    assert.equal(value, expected, key + " moved the viewer to " + detail());
    assert.equal(detail(), id);
  }
  // Fullscreen and exit remain available from the custom slider.
  await press("f");
  await page.waitForSelector(".stage:fullscreen");
  await slider.focus();
  await press("ArrowRight");
  assert.equal(await slider.getAttribute("aria-valuenow"), "52");
  assert.equal(detail(), id);
  await press("Shift+r");
  await view.locator('#imageWrap[aria-valuenow="50"]').waitFor();
  assert.equal(detail(), id);
  await slider.focus();
  await press("x");
  await page.waitForFunction(
    () => !document.fullscreenElement && !document.querySelector("dialog"),
  );
  assert.equal(detail(), null);

  // Return to the editor. A non-control area still steps between models.
  await page.locator('.grid article[data-id="' + id + '"] .info').click();
  await view.locator("#view").waitFor();
  await view.locator("h1").first().click();
  await press("ArrowRight");
  await page.waitForFunction(
    () => new URL(location.href).searchParams.get("detail") === "323/sol/01",
  );
  console.log("Editor arrows, fullscreen, restart, exit and next model passed");
} finally {
  await browser.close();
}

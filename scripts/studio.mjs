import { chromium } from "playwright";
import assert from "node:assert/strict";
import { browserArgs } from "./browser-args.mjs";

const browser = await chromium.launch({ args: browserArgs });
const base = process.argv[2] || "http://127.0.0.1:4285/";
const errors = [];
function controls(page) {
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const press = (k) => page.keyboard.press(k);
  const param = (k) => new URL(page.url()).searchParams.get(k);
  const article = (i) => page.locator('.grid article[data-slot="' + i + '"]');
  const verify = async (name) => {
    const width = await page.evaluate(
      () => document.body.scrollWidth - innerWidth,
    );
    assert(width <= 1, name + " overflowed by " + width + "px");
  };
  return { click, press, param, article, verify };
}
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const { click, press, param, article, verify } = controls(p);
  const live = async (sel) => {
    await p
      .frameLocator(sel)
      .locator("canvas,svg")
      .first()
      .waitFor({ state: "attached" });
    return (await p.locator(sel).elementHandle()).contentFrame();
  };
  await p.goto(base + "?prompt=011&family=gpt");
  await p.waitForSelector(".grid .poster");
  await press("Control+k");
  await p.waitForSelector(".quick input");
  await press("Escape");
  await p.waitForSelector("dialog", { state: "detached" });
  await click("Appearance");
  for (const color of ["Day", "Tide", "Bloom", "Night", "Day"]) {
    await click(color);
    await p.waitForFunction(
      (key) => document.documentElement.dataset.palette === key,
      color.toLowerCase(),
    );
    const img = await p
      .locator(".panorama")
      .evaluate((n) => getComputedStyle(n).backgroundImage);
    assert(img.includes(color.toLowerCase() + ".webp"));
    await verify(color);
  }
  await p.getByLabel("Show illustrations").uncheck();
  await p.locator(".panorama").waitFor({ state: "hidden" });
  await p.getByLabel("Reduce motion").check();
  await p.reload();
  await p.waitForSelector(".grid article");
  assert.equal(await p.getAttribute("html", "data-palette"), "day");
  assert.equal(await p.getAttribute("html", "data-motion"), "off");
  await click("Appearance");
  await p.getByLabel("Show illustrations").check();
  await p.getByLabel("Reduce motion").uncheck();
  await p.getByLabel("Follow device theme").check();
  await p.emulateMedia({ colorScheme: "dark" });
  await p.waitForFunction(
    () => document.documentElement.dataset.palette === "night",
  );
  await press("Escape");
  await press("q");
  await p.waitForSelector(".quick-preview");
  assert.equal(await p.locator("iframe").count(), 0);
  await press("ArrowRight");
  assert.equal(
    await p.locator(".peek-tools strong").textContent(),
    "gpt-6.1-terra",
  );
  await press("x");
  await p.waitForSelector(".quick-preview", { state: "detached" });
  await click("Choose layout visually");
  assert.equal(await p.locator(".layout-options button").count(), 9);
  await click("Use 4×1 layout");
  assert.equal(param("grid"), "4×1");
  await click("Choose layout visually");
  await click("Use 2×2 layout");
  await click("Play render 1");
  const initial = await live("article iframe");
  const grip = article(0).locator(".grip");
  const target = article(1).locator(".poster");
  await grip.dragTo(target);
  await p.waitForFunction(() =>
    new URL(location.href).searchParams.has("arrange"),
  );
  assert.equal(await article(1).getAttribute("data-id"), "011/luna/01");
  assert.equal(initial.isDetached(), false);
  assert.equal(await p.locator("article iframe").count(), 1);
  await p.waitForSelector("article iframe[data-loaded]");
  await initial.evaluate(() => {
    window.controlMarker = "preserved";
  });
  await click("Fullscreen card 2");
  await p.waitForSelector(".stage.expanded iframe");
  const across = await live(".stage iframe");
  assert.equal(across, initial, "Opening the viewer restarted the live card");
  assert.equal(await across.evaluate(() => window.controlMarker), "preserved");
  await click("Close result");
  await p.waitForSelector("article iframe");
  assert.equal(
    await live("article iframe"),
    initial,
    "Returning to the grid restarted the card",
  );
  console.log("Live iframe state survived fullscreen and back.");
  await click("Restart card 2");
  assert(initial.isDetached());
  const restarted = await live("article iframe");
  await click("Move card 2");
  await click("Move card 3");
  assert.equal(await article(2).getAttribute("data-id"), "011/luna/01");
  assert.equal(restarted.isDetached(), false);
  await article(2).locator(".grip").focus();
  await press("ArrowRight");
  assert.equal(await article(3).getAttribute("data-id"), "011/luna/01");
  assert.equal(restarted.isDetached(), false);
  await p.reload();
  await p.waitForSelector(".grid article");
  assert.equal(await article(3).getAttribute("data-id"), "011/luna/01");
  await click("Reset arrangement");
  assert.equal(param("arrange"), null);
  await click("Fullscreen card 2");
  await p.waitForSelector(".stage.expanded");
  assert.equal(param("detail"), "011/terra/01");
  const first = await live(".stage iframe");
  await click("Restart fullscreen");
  assert(first.isDetached());
  await p.waitForSelector(".stage:fullscreen");
  await click("Close result");
  await p.waitForSelector("dialog", { state: "detached" });
  assert(!param("detail"));
  await click("Blind");
  await click("Move card 1");
  await click("Move card 2");
  assert(!decodeURIComponent(p.url()).includes("luna"));
  await click("Quick preview 1");
  assert(!(await p.locator(".quick-preview").innerText()).includes("gpt-"));
  await click("Close preview");
  const beforeReveal = await article(0).getAttribute("data-id");
  await click("Reveal");
  assert.equal(await article(0).getAttribute("data-id"), beforeReveal);
  await p.close();
  console.log(
    "Palette persistence, system mode, motion, preview, layouts, three ways to swap live cards, blind order and fullscreen restart passed.",
  );
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const touch = controls(mobile);
  await mobile.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => {
      throw Error("No native fullscreen");
    };
  });
  await mobile.goto(base + "?tab=Prompts&status=complete");
  await mobile.waitForSelector(".shelf-preview");
  await touch.verify("Library");
  await touch.click("All sections");
  assert.equal(await mobile.locator("#site-sections .jump-item").count(), 7);
  await touch.click("Close sections");
  await mobile.locator(".shelf-preview").first().tap();
  await mobile.waitForSelector(".quick-preview");
  const name = () => mobile.locator(".peek-tools strong").textContent();
  const prior = await name();
  const img = await mobile.locator(".peek-image").boundingBox();
  await mobile.mouse.move(img.x + img.width * 0.7, img.y + img.height * 0.5);
  await mobile.mouse.down();
  await mobile.mouse.move(img.x + img.width * 0.3, img.y + img.height * 0.5, {
    steps: 5,
  });
  await mobile.mouse.up();
  assert.notEqual(await name(), prior);
  await touch.click("Fullscreen preview");
  await mobile.waitForSelector(".stage.expanded");
  await touch.verify("Simulated fullscreen");
  await touch.click("Next result");
  await mobile.waitForSelector(".stage.expanded");
  await touch.click("Close result");
  await mobile.waitForSelector("dialog", { state: "detached" });
  await mobile.goto(base + "?prompt=011&family=gpt");
  await mobile.waitForSelector(".poster");
  await mobile.locator(".grip").first().tap();
  await mobile.locator(".grip").nth(1).tap();
  await mobile.waitForFunction(() =>
    new URL(location.href).searchParams.has("arrange"),
  );
  await touch.click("Fullscreen grid");
  await mobile.waitForSelector("main.wide-grid");
  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [820, 1180],
    [1180, 820],
  ]) {
    await mobile.setViewportSize({ width, height });
    await touch.verify("Viewport " + width);
    assert(
      await mobile.locator("main.wide-grid .headline").isHidden(),
      "The prompt should leave the fullscreen grid clear at " + width,
    );
    assert(
      await mobile
        .locator("main.wide-grid .control-bar")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Grid controls overflowed at " + width,
    );
    const fit = await mobile.evaluate(() =>
      [...document.querySelectorAll(".grid article")].every((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth + 1 &&
          r.bottom <= innerHeight + 1 &&
          r.height > 60
        );
      }),
    );
    assert(fit, "Grid did not fit " + width);
  }
  await touch.click("Fullscreen grid");
  await mobile.waitForSelector("main.wide-grid", { state: "detached" });
  await touch.verify("Tablet");
  assert.deepEqual(errors, []);
  console.log(
    "Mobile library previews, swipe, mobile fullscreen fallback, touch swap and phone/tablet grid fit passed.",
  );
} finally {
  await browser.close();
}

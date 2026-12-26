// The gallery can be exercised against the local production build or Pages.
// This checks saved previews and local preferences without generating any runs.
import assert from "node:assert/strict";
import { chromium, webkit, firefox } from "playwright";
import { browserArgs } from "./browser-args.mjs";
const base = process.argv[2] || "http://127.0.0.1:4285/";
const engine = { chromium, webkit, firefox }[process.argv[3] || "chromium"];
const browser = await engine.launch(
  engine === chromium ? { args: browserArgs } : {},
);
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  p.setDefaultTimeout(16000);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "doNotTrack", { value: "1" }),
  );
  const { prompts, runs } = await (
    await p.request.get(base + "catalog.json")
  ).json();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const key = (k) => p.keyboard.press(k);
  const param = (k) => new URL(p.url()).searchParams.get(k);
  const tab = (name) =>
    p
      .getByRole("navigation")
      .getByRole("button", { name, exact: true })
      .click();
  const width = async (w, h = 844) => {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
      "Page overflow at " + w,
    );
  };
  const ids = () =>
    p
      .locator(".grid article")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
  const open = async (query) => {
    await p.goto(base + query, { waitUntil: "domcontentloaded" });
    await p.waitForSelector("main");
  };

  await open("?prompt=001&grid=2×1&family=gpt&page=2");
  const prior = await ids();
  await key("b");
  assert.equal(
    await button("Bookmark prompt").getAttribute("aria-pressed"),
    "true",
  );
  await p.reload();
  await p.waitForSelector("main");
  assert.equal(
    await button("Bookmark prompt").getAttribute("aria-pressed"),
    "true",
  );
  await tab("Prompts");
  await click("List view");
  await click("Bookmark Tropical Island");
  await click("Saved 2");
  assert.equal(await p.locator(".prompt-list article").count(), 2);
  await tab("Compare");
  assert.deepEqual(await ids(), prior);
  assert.equal(param("page"), "2");
  assert.equal(param("grid"), "2×1");
  assert.equal(param("family"), "gpt");
  await tab("Prompts");
  await p.waitForSelector(".prompt-list");
  assert.equal(await p.locator(".prompt-list article").count(), 2);
  await p.locator(".open-brief").first().click();
  assert.equal(param("browse"), "saved");
  await key("]");
  assert.equal(param("prompt"), "002");
  await key("]");
  assert.equal(param("prompt"), "001");
  await key("/");
  await click("Saved");
  assert.equal(await p.locator(".quick-list button").count(), 2);
  await p.locator(".quick input").fill("Island");
  await key("Enter");
  assert.equal(param("prompt"), "002");
  await click("Browse prompts");
  await p
    .locator("#prompt-scope")
    .getByText("All four verified", { exact: false })
    .first()
    .click();
  await p.waitForSelector(".grid .poster");
  assert.equal(param("browse"), "complete");
  await key("]");
  await key("]");
  assert.equal(
    param("prompt"),
    "004",
    "Complete sets should cross area boundaries",
  );
  const finished = new Set(runs.map((r) => r.prompt));
  const pending = prompts.find((task) => !finished.has(task.id));
  if (pending) {
    await open("?prompt=" + pending.id);
    await click("Random complete set");
    assert.equal(param("browse"), "complete");
    await p.waitForSelector(".poster");
    assert.equal(await p.locator(".empty").count(), 0);
  }

  await open("?prompt=001&family=gpt&grid=2×1&page=2");
  await key("s");
  const pane = p.getByRole("dialog", { name: "Split view" });
  await pane.waitFor();
  const range = p.getByRole("slider", { name: "Preview divider" });
  const left = pane.getByLabel("Left preview");
  const right = pane.getByLabel("Right preview");
  assert.equal(await left.inputValue(), "2", "Start on the displayed page");
  assert.equal(await right.inputValue(), "3");
  assert.equal(await range.inputValue(), "50");
  await key("ArrowRight");
  assert.equal(await range.inputValue(), "51");
  await key("End");
  assert.equal(await range.inputValue(), "100");
  await key("Home");
  assert.equal(await range.inputValue(), "0");
  await click("Center divider");
  const rect = await range.boundingBox();
  const y = rect.y + 0.5 * rect.height;
  await p.mouse.move(rect.x + 0.5 * rect.width, y);
  await p.mouse.down();
  await p.mouse.move(rect.x + 0.21 * rect.width, y, { steps: 7 });
  await p.mouse.up();
  assert(Math.abs(Number(await range.inputValue()) - 21) < 2);
  await click("Swap previews");
  assert.equal(await left.inputValue(), "3");
  assert.equal(await right.inputValue(), "2");
  await left.selectOption("2");
  assert.equal(
    await right.inputValue(),
    "3",
    "Picking the other side should swap the pair",
  );
  await right.selectOption("0");
  const images = await pane.locator("img").evaluateAll(async (nodes) => {
    await Promise.all(nodes.map((n) => n.decode()));
    return nodes.map((n) => n.getAttribute("src"));
  });
  assert.deepEqual(images, [
    "./runs/001/sol/01/preview.jpg",
    "./runs/001/luna/01/preview.jpg",
  ]);
  assert.equal(await p.locator("iframe").count(), 0);
  await key("Escape");
  await pane.waitFor({ state: "detached" });
  await click("Blind");
  await click("Split view");
  assert(!/gpt-|Luna|Astra|Terra|Sol/.test(await pane.textContent()));
  assert(!/gpt-|luna|astra|terra|sol/.test(p.url()));
  await width(390);
  const phoneRect = await range.boundingBox();
  await p.touchscreen.tap(
    phoneRect.x + phoneRect.width * 0.71,
    phoneRect.y + phoneRect.height * 0.5,
  );
  assert(Math.abs(Number(await range.inputValue()) - 71) < 2);
  await width(844, 390);
  assert(
    await pane.evaluate(
      (d) =>
        d.scrollWidth <= d.clientWidth + 1 &&
        d.scrollHeight <= d.clientHeight + 1,
    ),
    "Landscape split view should fit",
  );
  await click("Close split view");
  await click("Reveal");
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "Bookmarks, tab state, prompt groups, quick find, split view, keyboard, pointer, touch and blind mode passed.",
  );

  await width(390);
  await open("");
  await p.waitForSelector(".grid article");
  assert((await p.locator(".grid article").first().boundingBox()).y < 310);
  await click("Filters");
  await p.locator(".preset").click();
  assert.equal(param("family"), "gpt");
  await click("Filters");
  await click("Choose layout visually");
  await click("Use 1×2 layout");
  await p
    .locator(".bottom-pager")
    .getByRole("button", { name: "Next page" })
    .click();
  await p.waitForFunction(
    () => new URLSearchParams(location.search).get("page") === "2",
  );
  await p.waitForFunction(
    () =>
      document.querySelector(".grid article").getBoundingClientRect().top <
      innerHeight * 0.4,
  );
  assert.equal(
    await p.locator("article").first().getAttribute("data-id"),
    "001/sol/01",
  );
  await click("Browse library");
  await p
    .locator("#mobile-library")
    .getByLabel("Class", { exact: true })
    .selectOption("Games");
  assert.equal(param("prompt"), "004");
  await p
    .locator("#mobile-library")
    .getByLabel("Subclass")
    .selectOption("Puzzles");
  await click("Close library");
  assert.equal(param("prompt"), "005");
  await tab("Prompts");
  await click("Prompt filters");
  await p.getByLabel("Input type").selectOption("audio");
  await click("Prompt filters");
  assert.equal(
    await p.locator(".prompt-shelf article").count(),
    Math.min(24, prompts.filter((t) => t.asset?.endsWith(".wav")).length),
  );
  await click("List view");
  for (const w of [320, 375, 430, 768, 820, 1024, 1180, 1440]) await width(w);
  await click("Card view");
  await width(390);
  await open("?prompt=015&grid=2×2");
  await p.waitForSelector(".grid .poster");
  for (const w of [320, 350, 390, 430, 640, 740, 820, 1081, 1280, 1440]) {
    await width(w);
    assert(
      await p
        .locator(".card-line")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Card controls clipped at " + w,
    );
    assert(
      await p
        .locator(".art")
        .first()
        .evaluate((el) => !el.querySelector(".art-controls")),
      "Do not cover the render",
    );
  }
  await p.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Disabled", "QuotaExceededError");
    };
    Storage.prototype.getItem = () => {
      throw new DOMException("Disabled", "SecurityError");
    };
  });
  await open("?prompt=001");
  await click("Bookmark prompt");
  await p.getByText(/Storage is unavailable/).waitFor();
  await key("/");
  await click("Saved");
  assert.equal(await p.locator(".quick-list button").count(), 1);
  await key("Escape");
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "Mobile paging, library topics, filters, compact list and card control sizing passed.",
  );
} finally {
  await browser.close();
}

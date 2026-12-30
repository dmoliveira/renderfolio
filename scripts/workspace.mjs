import assert from "node:assert/strict";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { openSection } from "./section-nav.mjs";
import { pickCatalog } from "./catalog-picker.mjs";

const base = process.argv[2] || "http://127.0.0.1:4285/";
const browser = await chromium.launch({ args: browserArgs });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "doNotTrack", { value: "1" }),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const param = (k) => new URL(p.url()).searchParams.get(k);
  const initial =
    "?prompt=001&grid=2%C3%971&company=OpenAI&page=2&arrange=2-2.1";
  await p.goto(base + initial);
  await p.waitForSelector(".grid .poster");
  const slots = () =>
    p
      .locator(".grid article")
      .evaluateAll((rows) =>
        rows
          .sort((a, b) => Number(a.dataset.slot) - Number(b.dataset.slot))
          .map((r) => r.dataset.id),
      );
  const original = await slots();
  await click("Measurements");
  assert.deepEqual(["company", "grid", "page", "arrange"].map(param), [
    "OpenAI",
    "2×1",
    "2",
    "2-2.1",
  ]);
  const region = p.getByRole("region", { name: "Comparison measurements" });
  const { runs } = await (await p.request.get(base + "catalog.json")).json();
  const selected = runs.filter(
    (r) =>
      r.prompt === "001" &&
      r.company === "OpenAI" &&
      !r.missing &&
      !r.test?.errors,
  );
  assert.equal(await region.locator("tbody tr").count(), selected.length);
  for (const r of selected) {
    const row = region
      .locator("tr")
      .filter({ hasText: r.model })
      .filter({ hasText: r.total?.toLocaleString("en-US") || "—" })
      .first();
    assert(await row.isVisible(), r.id);
  }
  await click("Save view");
  await p.reload();
  await region.waitFor();
  const rail = p.locator(".library");
  await rail
    .locator(".queue-prompt")
    .filter({ hasText: "Tropical Island" })
    .click();
  assert.equal(param("prompt"), "002");
  await rail.locator(".saved-view-row button").first().click();
  assert.deepEqual(
    ["prompt", "company", "grid", "page", "arrange", "display"].map(param),
    ["001", "OpenAI", "2×1", "2", "2-2.1", "metrics"],
  );
  await click("Renders");
  assert.deepEqual(await slots(), original);
  await pickCatalog(p, "Provider", "All providers");
  await click("Blind");
  assert.equal(
    await p.getByRole("button", { name: "Measurements", exact: true }).count(),
    0,
  );
  await click("Reveal");
  await openSection(p, "Progress");
  await p.waitForSelector(".matrix-table");
  await openSection(p, "Prompts");
  await p.waitForSelector(".prompt-shelf");
  await openSection(p, "Compare");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Browse library");
  const drawer = p.locator("#mobile-library");
  await drawer.locator(".saved-view-row button").first().click();
  await region.waitFor();
  assert.equal(await drawer.isVisible(), false);
  await click("Browse library");
  await drawer.getByRole("button", { name: /^Remove saved view/ }).click();
  await click("Close library");
  await p.reload();
  await region.waitFor();
  assert.equal(await p.locator(".saved-view-row").count(), 0);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Overflow at " + width,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Workspace navigation, saved comparisons, metric parity, exact grid restore, blind mode, deletion and mobile drawer passed.",
  );
} finally {
  await browser.close();
}

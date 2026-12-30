import { pickCatalog } from "./catalog-picker.mjs";
import { chromium, firefox, webkit } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { controllerPage } from "./gamepad-harness.mjs";
import assert from "node:assert/strict";
const engine = { chromium, firefox, webkit }[process.argv[3] || "chromium"];
const browser = await engine.launch({
  args: engine === chromium ? browserArgs : [],
});
const url = process.argv[2] || "http://127.0.0.1:4285/";
try {
  const { page: p, errors, tap } = await controllerPage(browser, url);
  await p.setViewportSize({ width: 1440, height: 980 });
  p.setDefaultTimeout(9000);
  const side = p.locator(".library");
  const button = (name) => side.getByRole("button", { name, exact: true });
  const topic = side.getByRole("button", { name: /^Movement and game feel/ });
  await p.goto(url + "?prompt=015&family=gpt&browse=games");
  await p.getByRole("button", { name: "Play card 1", exact: true }).click();
  await p.waitForSelector("article iframe[data-loaded]");
  const frame = await p.locator("article iframe").elementHandle();
  const start = p.url();
  await button("All areas").click();
  const jump = side.getByRole("button", { name: /^Jump to area:/ });
  await jump.click();
  const directory = side.getByRole("dialog", { name: "Jump to area" });
  const areaNames = await side
    .locator(".area-row .area span")
    .allTextContents();
  assert.equal(areaNames[0], "3D worlds");
  assert.deepEqual(
    await directory.locator(".catalog-option span").allTextContents(),
    areaNames,
  );
  await directory.getByRole("searchbox").fill("sprites");
  assert.equal(await directory.locator(".catalog-option").count(), 1);
  await p.keyboard.press("ArrowDown");
  assert.equal(
    await p.locator(":focus").getAttribute("aria-label"),
    "Images & sprites",
  );
  await p.keyboard.press("Escape");
  assert.equal(
    await jump.evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(p.url(), start);
  await button("Expand Games").click();
  await topic.focus();
  await p.keyboard.press("Enter");
  await side.getByText("Flux Rider", { exact: true }).waitFor();
  assert.equal(await topic.getAttribute("aria-expanded"), "true");
  assert.equal(await side.locator(".tabs .active").count(), 1);
  await button("Collapse Original games").click();
  await button("Expand Original games").waitFor();
  assert.equal(await side.getByText("Flux Rider").count(), 1);
  assert.equal(await side.locator(".tabs .active").count(), 0);
  assert.equal(p.url(), start);
  assert(
    await frame.evaluate(
      (el) => el.isConnected && el === document.querySelector("article iframe"),
    ),
  );
  await p.reload({ waitUntil: "domcontentloaded" });
  await side.getByText("Flux Rider", { exact: true }).waitFor();
  await button("Expand Original games").waitFor();
  await button("Collapse all sections").click();
  assert.equal(await side.locator(".branch:visible").count(), 0);
  await button("Expand all sections").click();
  assert.equal(
    await side.locator(".branch:visible").count(),
    await side.locator(".area").count(),
  );
  assert(
    await side.evaluate((node) =>
      [...node.querySelectorAll(".fold-area,.fold-topic")].every((button) => {
        const region = document.getElementById(
          button.getAttribute("aria-controls"),
        );
        return (
          region &&
          region.hidden === (button.getAttribute("aria-expanded") === "false")
        );
      }),
    ),
  );
  // Visit every nested disclosure and check that the whole catalog is
  // reachable exactly once. Close each after reading it to keep the DOM small.
  const { prompts } = await (await p.request.get(url + "catalog.json")).json();
  const ids = await side.evaluate(async (node) => {
    const read = (el) =>
      [...el.querySelectorAll(".tabs button small")].map(
        (label) => label.textContent.match(/^#(\d+)/)?.[1],
      );
    const seen = read(node);
    for (const toggle of node.querySelectorAll(
      '.fold-topic[aria-expanded="false"]',
    )) {
      toggle.click();
      await new Promise(requestAnimationFrame);
      const region = document.getElementById(
        toggle.getAttribute("aria-controls"),
      );
      seen.push(...read(region.parentElement));
      toggle.click();
      await new Promise(requestAnimationFrame);
    }
    return seen.sort();
  });
  assert.deepEqual(ids, prompts.map((p) => p.id).sort());
  console.log("Reachable prompts in the folding library", ids.length);
  await button("Collapse all sections").click();
  await button("Expand Games").focus();
  await tap(0, 15);
  assert.equal(p.url(), start);
  assert.equal(await p.locator("dialog[open]").count(), 0);
  await p.keyboard.press("Space");
  await side.getByText("Flux Rider", { exact: true }).click();
  assert.equal(new URL(p.url()).searchParams.get("prompt"), "544");
  await button("Collapse Games").click();
  await p.keyboard.press("]");
  assert.equal(new URL(p.url()).searchParams.get("prompt"), "545");
  assert.equal(await button("Expand Games").count(), 1);
  await button("Expand Games").click();
  await side.getByText("Updraft Valley", { exact: true }).waitFor();
  assert.equal(await side.locator(".tabs .active").count(), 1);
  await p.setViewportSize({ width: 1112, height: 720 });
  assert(await side.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("button", { name: "Browse library" }).click();
  await pickCatalog(p.locator("#mobile-library"), "Area", "Famous places");
  assert.equal(new URL(p.url()).searchParams.get("prompt"), "010");
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "Separate folds, topics, persistence, play continuity, collapse all and mobile passed.",
  );
} finally {
  await browser.close();
}

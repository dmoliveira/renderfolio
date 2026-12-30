// Check the local build in Chromium. All requests, including fonts, are local.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { checkReleasePanel } from "./check-release-panel.mjs";
import { browserArgs } from "./browser-args.mjs";

const dist = process.argv[2] || "dist";
const capture = process.argv[3];
assert(fs.existsSync(path.join(dist, "index.html")), "Run npm run build first");
const local = "https://renderfolio.test/";
const browser = await chromium.launch({ args: browserArgs });
try {
  const page = await browser.newPage({
    viewport: { width: 1250, height: 900 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(50000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== new URL(local).origin) return r.abort();
    const key = url.pathname.slice(1) || "index.html";
    if (!/^[a-zA-Z0-9._/-]+$/.test(key) || key.includes("..")) return r.abort();
    const file = [dist, "public"]
      .map((base) => path.join(base, key))
      .find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    return file
      ? r.fulfill({ path: file })
      : r.fulfill({ status: 404, body: "" });
  });
  const tool = page.getByRole("button", { name: "Inspect image", exact: true });
  const viewport = page.locator(".image-window");
  const region = page.getByLabel("Image region");
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function open(id, args = "") {
    await page.goto(
      local +
        "?prompt=" +
        id +
        "&iteration=Run%201&grid=2%C3%972&viewport=960" +
        args,
    );
    await button("View prompt").click();
    await tool.click();
    await region.waitFor();
    await page.locator(".image-caption").waitFor();
  }
  async function snap(tag) {
    const d = page.locator("dialog");
    assert(
      await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Dialog overflows on " + tag,
    );
    assert(
      await page
        .locator(".image-tools")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Controls overflow on " + tag,
    );
    assert(
      await page
        .locator(".pose-numbers span")
        .evaluateAll((labels) =>
          labels.every(
            (el) =>
              el.getBoundingClientRect().y >=
              document.querySelector(".image-crop").getBoundingClientRect()
                .bottom,
          ),
        ),
      "Numbers stay below the sprites",
    );
    assert.deepEqual(errors, []);
    if (capture)
      await page.screenshot({
        path: path.join(capture, tag + ".jpg"),
        type: "jpeg",
        quality: 84,
        animations: "disabled",
      });
    console.log(
      tag,
      await region.inputValue(),
      await page.locator(".image-caption").innerText(),
    );
  }
  await open("063");
  assert.equal(await region.inputValue(), "Walk");
  await button("Markers").click();
  assert.equal(await page.locator(".pose-numbers span").count(), 7);
  await snap("walk-desktop");
  await button("1:1").click();
  assert.equal(
    await page.locator(".image-crop").evaluate((el) => el.clientWidth),
    530,
  );
  await button("4×").click();
  const box = await viewport.boundingBox();
  const before = await viewport.evaluate((e) => e.scrollLeft);
  assert(before > 0);
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 90, y, { steps: 3 });
  await page.mouse.up();
  assert(
    (await viewport.evaluate((e) => e.scrollLeft)) >= before + 80,
    "Drag moves the crop",
  );
  const dragged = await viewport.evaluate((el) => el.scrollLeft);
  await viewport.press("ArrowLeft");
  await page.waitForFunction(
    (start) => document.querySelector(".image-window").scrollLeft < start,
    dragged,
  );
  assert.equal(await region.inputValue(), "Walk");
  await region.selectOption("Run");
  assert.equal(await button("Fit").getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".pose-numbers span").count(), 8);
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("run-mobile");
  await page.setViewportSize({ width: 320, height: 680 });
  await snap("run-small");
  const marker = page.getByLabel("Image marker", { exact: true });
  await region.selectOption("Breakables");
  assert.equal(await page.locator(".pose-numbers span").count(), 9);
  await button("4×").click();
  await button("Next marker").click();
  assert.equal(await marker.inputValue(), "0");
  assert.equal(await viewport.evaluate((el) => el.scrollLeft), 0);
  await button("Previous marker").click();
  assert.equal(await marker.inputValue(), "8");
  assert(
    await viewport.evaluate(
      (el) => el.scrollLeft > el.scrollWidth - el.clientWidth - 2,
    ),
  );
  await snap("pot-small");
  await region.selectOption("Collectibles");
  assert.equal(await marker.inputValue(), "-1");
  await marker.selectOption("1");
  await button("2×").click();
  assert.equal(
    await page.locator('.pose-numbers span[data-current="true"]').innerText(),
    "2",
  );
  await page.getByText("x 1045 · y 723", { exact: true }).waitFor();
  await snap("crystal-small");
  await region.selectOption("Blue slashes");
  assert.equal(await page.locator(".pose-numbers span").count(), 4);
  await marker.selectOption("2");
  await snap("slashes-small");
  await region.selectOption("Blocks and falls");
  assert.equal(await page.locator(".pose-numbers span").count(), 9);
  assert.equal(await marker.inputValue(), "-1");
  await marker.selectOption("8");
  await page.getByText("x 1489 · y 163", { exact: true }).waitFor();
  await region.selectOption("Ledges");
  assert.equal(await page.locator(".pose-numbers span").count(), 4);
  assert.equal(await marker.inputValue(), "-1");
  await marker.selectOption("0");
  await page.getByText("x 1007 · y 215", { exact: true }).waitFor();
  await snap("terrain-small");
  await button("Markers").click();
  await marker.waitFor({ state: "detached" });

  await tool.click();
  assert.equal(await viewport.count(), 0);
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  await page.setViewportSize({ width: 834, height: 986 });
  await open("332");
  assert.equal(await region.inputValue(), "Row 1 · Column 3");
  await button("1:1").click();
  const metrics = await page.locator(".image-crop").evaluate((el) => {
    const r = el.getBoundingClientRect(),
      s = el.querySelector("img").getBoundingClientRect();
    return [r.width, r.height, r.x - s.x, r.y - s.y];
  });
  assert.deepEqual(metrics, [362, 362, 724, 0]);
  assert(
    (
      await page
        .getByText("Comparison notes and measurements")
        .getAttribute("href")
    ).endsWith("benchmark-batch-331-333-2026-12-29.md"),
  );
  await snap("bicycle-tablet");
  await region.selectOption("Full sheet");
  assert.equal(await page.locator(".image-crop b").count(), 1);
  await snap("bicycle-sheet");
  await page.setViewportSize({ width: 390, height: 844 });
  await open("331", "&blind=1");
  assert.equal(await region.inputValue(), "Row 2 · Column 2");
  assert.equal(
    await page.getByText("Comparison notes and measurements").count(),
    0,
  );
  await snap("tree-mobile");
  const notes = page.getByText("Comparison notes and measurements");
  const first = "storm-front-2026-12-29.md";
  const second = "storm-front-10m-2026-12-29.md";
  for (const [query, expected] of [
    ["&iteration=Run%201", [first]],
    ["&iteration=Run%202", [second]],
    ["", [first, second]],
    ["&blind=1", []],
  ]) {
    await page.goto(local + "?prompt=272" + query);
    await button("View prompt").click();
    const links = await notes.evaluateAll((nodes) =>
      nodes.map((el) => el.getAttribute("href").split("/").at(-1)),
    );
    assert.deepEqual(links, expected, query);
  }
  await page.goto(local + "?prompt=119");
  await button("View prompt").click();
  assert.equal(await notes.count(), 1);
  assert.match(await notes.innerText(), /Run 1 \+ Run 2/);
  await page.goto(local + "?prompt=001");
  await button("View prompt").click();
  assert.equal(await tool.count(), 0);
  assert.deepEqual(errors, []);
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  console.log("Inspector checks passed");
  await checkReleasePanel(page, local, capture);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

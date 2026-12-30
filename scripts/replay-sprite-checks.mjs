// Read only local, verified 5-minute submissions, one frame at a time.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "./replay-inputs.mjs";
import { browserArgs } from "./browser-args.mjs";
import { observeSheet } from "./observe-sheet.mjs";
import { placeStrips } from "./strip-matching.mjs";
import { observeWalk, checkWalk } from "./walk-metrics.mjs";
import { observeArcs, checkArcs } from "./arc-metrics.mjs";
import { observePacking, checkPacking } from "./atlas-metrics.mjs";
import { readInventory } from "./atlas-inventory.mjs";
import { dragProps } from "./prop-drag.mjs";
import { checkScarf, observePairs } from "./scarf-replay.mjs";
import { checkPickup } from "./pickup-replay.mjs";
import { walkRoute } from "./sprite-path.mjs";
import { checkPoses } from "./fox-controls.mjs";
import {
  coverage,
  itemCoverage,
  terrainCoverage,
} from "./forest-reference.mjs";

const ids = process.argv.slice(2);
assert(
  ids.length &&
    ids.every((id) =>
      /^(063|11[5-7]|33[4-9]|34[0-9]|35[0-3])(?:\/(?:luna|terra|sol|astra)\/01)?$/.test(
        id,
      ),
    ),
  "Pass a sprite prompt or run ID with forest.png",
);
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
async function inspect({ run, source, task, input }) {
  assert.equal(task.asset, "assets/015/forest.png");
  assert.equal(run.limitSeconds, 300);
  assert.equal(run.effort, "xhigh");
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    serviceWorkers: "block",
  });
  try {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
    page.setDefaultTimeout(60000);
    await page.route("**/*", (route) => route.abort());
    await page.addInitScript(observeSheet, {
      sheetWidth: 1536,
      sheetHeight: 1024,
    });
    const model = run.id.split("/")[1];
    if (task.id === "335") await page.addInitScript(observeWalk, { model });
    if (task.id === "336") await page.addInitScript(observeArcs);
    if (task.id === "337") await page.addInitScript(observePacking);
    if (task.id === "341") await page.addInitScript(observePairs, model);
    await page.setContent(
      '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
    );
    const view = page.frames()[1];
    await page.locator("iframe").evaluate(
      (el, doc) => {
        el.srcdoc = doc;
      },
      frame(source, engine, false, input, "forest.png"),
    );
    await view.waitForFunction(
      () =>
        document.URL === "about:srcdoc" &&
        document.readyState === "complete" &&
        typeof window.__sheetSample === "function",
    );
    await page.waitForTimeout(2500);
    const raw = await view.evaluate(() => window.__sheetSample());
    const poses =
      task.id === "334" ? await checkPoses(view, run.id.split("/")[1]) : null;
    const walk = task.id === "335" ? await checkWalk(view, model) : null;
    const packing = task.id === "337" ? await checkPacking(view) : null;
    const inventory = packing
      ? await readInventory(view, model, packing)
      : null;
    const props = task.id === "338" ? await dragProps(view, model) : null;
    const route = task.id === "339" ? await walkRoute(view, model) : null;
    const pickup = task.id === "340" ? await checkPickup(view, model) : null;
    const scarves = task.id === "341" ? await checkScarf(view, model) : null;
    assert.deepEqual(errors, [], run.id);
    const exact = raw.sources.length === 1 && raw.sources[0] === input;
    const arcs =
      task.id === "336" && exact
        ? await checkArcs(view, input, raw.rectangles)
        : null;
    const embedded = placeStrips(source, input, raw.strips);
    const aligned = embedded.filter((b) => b.status === "exact");
    const cutouts = raw.writes.filter(
      (s) => s.clear > 20 && s.solid + s.soft > 100,
    );
    return {
      id: run.id,
      model: run.model,
      sheetConfirmed: exact,
      truncated: raw.truncated,
      embedded,
      embeddedCoverage: aligned.length ? coverage(aligned) : null,
      coverage: exact ? coverage(raw.rectangles) : null,
      rectangles: exact ? raw.rectangles : null,
      ...(exact && Number(task.id) >= 337
        ? { items: itemCoverage(raw.rectangles) }
        : {}),
      ...(exact && task.id === "342"
        ? { terrain: terrainCoverage(raw.rectangles) }
        : {}),
      partialWrites: cutouts.length,
      masks: {
        clear: cutouts.reduce((n, c) => n + c.clear, 0),
        partial: cutouts.reduce((n, c) => n + c.soft, 0),
        opaque: cutouts.reduce((n, c) => n + c.solid, 0),
        sizes: new Set(cutouts.map((c) => c.width + "x" + c.height)).size,
      },
      visibleSources: raw.visibleSources,
      ...(poses ? { poses } : {}),
      ...(poses?.boxes ? { displayedBoxes: coverage(poses.boxes) } : {}),
      ...(walk ? { walk } : {}),
      ...(arcs ? { arcs } : {}),
      ...(packing ? { packing, inventory } : {}),
      ...(props ? { props } : {}),
      ...(route ? { route } : {}),
      ...(pickup ? { pickup } : {}),
      ...(scarves ? { scarves } : {}),
    };
  } finally {
    await page.close();
  }
}
try {
  for (const request of replayInputs(ids).values()) {
    try {
      console.log(JSON.stringify(await inspect(request)));
    } catch (error) {
      console.error(request.run.id, error.message.slice(0, 240));
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}

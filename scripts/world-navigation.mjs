// Replay navigation on a public world locally. This never records or edits a submission.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { assess } from "./camera-pose.mjs";
import { stagePlan, exerciseStages } from "./world-stages.mjs";
import { frame } from "../src/frame.js";
import { families } from "../src/types.ts";
import { sourceText } from "../src/source.js";

const read = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
const sha = (content) => createHash("sha256").update(content).digest("hex");
const engine = fs.readFileSync("public/three.js", "utf8");
const expectedEngine = read("prompts/engine.json").files["three.js"];
assert.equal(
  sha(engine),
  expectedEngine,
  "Use the pinned runtime from node scripts/vendor.mjs",
);
const catalog = read("public/catalog.json");
const stages = process.argv[2] === "--stages";
const requested = process.argv.slice(stages ? 3 : 2);
assert(
  requested.length,
  "Supply a prompt ID or run ID, e.g. 259 or 259/sol/01",
);
const runs = new Map();
function order(run) {
  const index = families.indexOf(run.id.split("/")[1]);
  return index < 0 ? families.length : index;
}
for (const selector of requested) {
  assert(
    /^\d{3}(?:\/[a-z0-9-]+\/\d{2})?$/.test(selector),
    "Invalid run selector",
  );
  const task = catalog.prompts.find((p) => p.id === selector.slice(0, 3));
  assert(
    task?.class === "3D worlds" && !task.asset,
    "Select a 3D world without an external input",
  );
  const selected = catalog.runs.filter(
    (r) =>
      (selector === r.id || (selector === r.prompt && r.iteration === 1)) &&
      !r.missing &&
      !r.test?.errors,
  );
  assert(selected.length, "No published results for " + selector);
  for (const run of selected.sort((a, b) => order(a) - order(b))) {
    assert(
      /^\d{3}\/[a-z0-9-]+\/\d{2}$/.test(run.id) &&
        run.id.startsWith(task.id + "/"),
    );
    const base = "public/runs/" + run.id + "/";
    const meta = read(base + "metadata.json");
    const source = sourceText(read(base + "source.json"));
    for (const item of [run, meta]) {
      assert.equal(item.id, run.id);
      assert.equal(item.sha256, sha(source));
      assert.equal(item.engineHash, expectedEngine);
      if (item.iteration === 1) assert.equal(item.promptHash, task.hash);
    }
    const plan = stages ? stagePlan(run.id) : null;
    assert(!stages || plan, "No stage controls for " + run.id);
    runs.set(run.id, { run, source, task, plan });
  }
}

// Observe the rendered camera, including transformations inherited from a parent.
function observe() {
  const Renderer = THREE.WebGLRenderer;
  class ObservedRenderer extends Renderer {
    constructor(...args) {
      super(...args);
      const original = this.render;
      this.render = function (scene, camera) {
        const result = original.apply(this, arguments);
        if (!this.getRenderTarget() && camera?.isPerspectiveCamera) {
          window.__renderfolioScene = scene;
          window.__renderfolioPose = {
            position: camera.getWorldPosition(new THREE.Vector3()).toArray(),
            rotation: camera
              .getWorldQuaternion(new THREE.Quaternion())
              .toArray(),
          };
        }
        return result;
      };
    }
  }
  THREE = { ...THREE, WebGLRenderer: ObservedRenderer };
}

async function exercise(page, { source, task, plan }) {
  await page.route("**/*", (r) => r.abort());
  await page.setContent(
    '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
  );
  const el = page.locator("iframe");
  await el.evaluate(
    (e, html) => {
      e.srcdoc = html;
    },
    frame(
      source,
      engine + "\n;(" + observe.toString() + ")();",
      Boolean(task.controls || task.game),
    ),
  );
  const view = page.frames()[1];
  await view
    .waitForFunction(() => Boolean(window.__renderfolioPose), null, {
      timeout: 12000,
    })
    .catch(() => {});
  const pose = () => view.evaluate(() => window.__renderfolioPose || null);
  await page.waitForTimeout(plan ? 1600 : 1200);
  if (plan) return exerciseStages(page, view, plan);
  const samples = { opening: await pose() };
  if (!samples.opening)
    return { ...assess(samples), reason: "No perspective camera observed" };
  await page.waitForTimeout(800);
  samples.still = await pose();
  await el.focus();
  await page.keyboard.down("w");
  await page.waitForTimeout(750);
  await page.keyboard.up("w");
  await page.waitForTimeout(300);
  samples.moved = await pose();
  let input = "W";
  if (assess(samples).movement !== "passed") {
    input = "drag";
    await page.mouse.move(450, 260);
    await page.mouse.down();
    await page.mouse.move(554, 282, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(2000);
    samples.moved = await pose();
  }
  const home = view
    .getByRole("button", { name: /\bhome\b|reset (camera|view)|opening view/i })
    .first();
  const button = (await home.isVisible())
    ? home
    : view.locator("button#home:visible").first();
  if (await button.isVisible()) {
    await button.click();
    await page.waitForTimeout(1800);
    samples.home = await pose();
  }
  return { input, ...assess(samples), samples };
}
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const [id, entry] of runs) {
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
    const result = { id, sha256: entry.run.sha256, errors };
    try {
      Object.assign(result, await exercise(page, entry));
    } catch (e) {
      errors.push(e.message.split("\n")[0].slice(0, 160));
    } finally {
      await page.close();
    }
    if (errors.length) {
      if (stages) result.stages = "inconclusive";
      else result.home = result.movement = "inconclusive";
      process.exitCode = 1;
    }
    console.log(JSON.stringify(result));
  }
} finally {
  await browser.close();
}

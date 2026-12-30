// Replay navigation on a public world locally. This never records or edits a submission.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { gearPlan, exerciseGear } from "./gear-route.mjs";
import { airshipPlan, exerciseAirship } from "./airship-route.mjs";
import { riverPlan, exerciseRiver } from "./river-route.mjs";
import { terrainPlan, exerciseTerrain } from "./terrain-stream.mjs";
import { cavePlan, exerciseCave } from "./cavern-routes.mjs";
import { trailPlan, exerciseTrail } from "./canopy-routes.mjs";
import { snowPlan, exerciseSnow } from "./snowfall.mjs";
import { summitPlan, exerciseSummit } from "./summit-route.mjs";
import { exerciseDaylight } from "./daylight.mjs";
import {
  shaderCamera,
  shaderPose,
  watchShaderCamera,
} from "./shader-camera.mjs";
import { exerciseOrbit } from "./orbit-checks.mjs";
import { assess } from "./camera-pose.mjs";
import { stagePlan, exerciseStages } from "./world-stages.mjs";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "./replay-inputs.mjs";
const orbit = process.argv[2] === "--orbit";
const gear = process.argv[2] === "--gear";
const airship = process.argv[2] === "--airship";
const river = process.argv[2] === "--river";
const terrain = process.argv[2] === "--terrain";
const stages = process.argv[2] === "--stages";
const trails = process.argv[2] === "--trails";
const snow = process.argv[2] === "--snow";
const summit = process.argv[2] === "--summit";
const sun = process.argv[2] === "--sun";
const mode = [
  orbit,
  river,
  terrain,
  stages,
  trails,
  sun,
  snow,
  summit,
  airship,
  gear,
];
const requested = process.argv.slice(mode.some(Boolean) ? 3 : 2);
const runs = replayInputs(requested);
for (const [id, entry] of runs) {
  if (orbit) {
    assert(
      /^00[123]\/(luna|terra|sol|astra)\/01$/.test(id) &&
        entry.task.class === "3D scenes" &&
        !entry.task.asset,
      "Use an original scene ID such as 001/luna/01",
    );
    continue;
  }
  assert(
    entry.task.class === "3D worlds" && !entry.task.asset,
    "Select a 3D world without an external input",
  );
  if (gear) {
    entry.gearControls = gearPlan(id);
    assert(entry.gearControls, "No gear controls for " + id);
  }
  if (airship) {
    entry.airshipControls = airshipPlan(id);
    assert(entry.airshipControls, "No airship controls for " + id);
  }
  if (summit) {
    entry.summitControls = summitPlan(id);
    assert(entry.summitControls, "No summit controls for " + id);
  }
  if (river) {
    entry.riverControls = riverPlan(id);
    assert(entry.riverControls, "No river controls for " + id);
  }
  if (terrain) {
    entry.terrainControls = terrainPlan(id);
    assert(entry.terrainControls, "No terrain controls for " + id);
  }
  if (snow) {
    entry.snowControls = snowPlan(id);
    assert(entry.snowControls, "No snow controls for " + id);
  }
  if (sun)
    assert(
      /^271\/(luna|terra|sol|astra)\/01$/.test(id),
      "No sun controls for " + id,
    );
  if (trails) {
    entry.trail = trailPlan(id) ?? cavePlan(id);
    assert(entry.trail, "No trail controls for " + id);
  }
  if (stages) {
    entry.plan = stagePlan(id);
    assert(entry.plan, "No stage controls for " + id);
  }
}

function observe() {
  const Renderer = THREE.WebGLRenderer;
  class ObservedRenderer extends Renderer {
    constructor(...args) {
      super(...args);
      const original = this.render;
      this.render = function (scene, camera) {
        const result = original.apply(this, arguments);
        if (!this.getRenderTarget() && camera?.isPerspectiveCamera) {
          window.__renderfolioShadows = this.shadowMap.enabled;
          window.__renderfolioScene = scene;
          window.__renderfolioCamera = camera;
          window.__renderfolioRenders = (window.__renderfolioRenders || 0) + 1;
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

async function exercise(
  page,
  {
    run,
    source,
    task,
    plan,
    trail,
    riverControls,
    terrainControls,
    snowControls,
    summitControls,
    gearControls,
    airshipControls,
  },
) {
  const lens = shaderCamera(run.id);
  const observer = lens
    ? "(" +
      watchShaderCamera.toString() +
      ")(" +
      JSON.stringify(lens) +
      "," +
      shaderPose.toString() +
      ");"
    : "(" + observe.toString() + ")();";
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
      engine + "\n;" + observer,
      Boolean(task.controls || task.game),
    ),
  );
  const view = page.frames()[1];
  await view
    .waitForFunction(
      () =>
        Boolean(window.__renderfolioShaderPose?.() || window.__renderfolioPose),
      null,
      {
        timeout: orbit ? 60000 : 12000,
      },
    )
    .catch(() => {});
  const pose = () =>
    view.evaluate(
      () =>
        window.__renderfolioShaderPose?.() || window.__renderfolioPose || null,
    );
  await page.waitForTimeout(plan ? 1600 : 1200);
  if (orbit) return exerciseOrbit(page, view);
  if (gearControls) return exerciseGear(page, view, gearControls);
  if (airshipControls) return exerciseAirship(page, view, airshipControls);
  if (summitControls) return exerciseSummit(page, view, summitControls);
  if (riverControls) return exerciseRiver(page, view, riverControls);
  if (terrainControls) return exerciseTerrain(page, view, terrainControls);
  if (snowControls) return exerciseSnow(page, view, snowControls);
  if (sun) return exerciseDaylight(page, view);
  if (trail?.legs) return exerciseCave(page, view, trail);
  if (trail) return exerciseTrail(page, view, trail);
  if (plan) return exerciseStages(page, view, plan);
  const samples = { opening: await pose() };
  if (!samples.opening)
    return { ...assess(samples), reason: "No supported camera observed" };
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
      if (orbit) result.zoom = result.drag = { status: "inconclusive" };
      else if (gear) result.gear = "inconclusive";
      else if (airship) result.airship = "inconclusive";
      else if (summit) result.summit = "inconclusive";
      else if (river) result.river = "inconclusive";
      else if (terrain) result.terrain = "inconclusive";
      else if (snow) result.snow = "inconclusive";
      else if (sun) result.sun = "inconclusive";
      else if (trails) result.trails = "inconclusive";
      else if (stages) result.stages = "inconclusive";
      else result.home = result.movement = "inconclusive";
      process.exitCode = 1;
    }
    console.log(JSON.stringify(result));
  }
} finally {
  await browser.close();
}

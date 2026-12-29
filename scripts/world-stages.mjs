// Replay known controls on specific archived iterations. No model requests.
import { difference as poseChange } from "./camera-pose.mjs";
import { difference as rgbChange } from "./drawing-metrics.mjs";

const forest = {
  luna: ["#day", "#year"],
  terra: ["#before", "#after"],
  sol: ["#day", "#year"],
  astra: ["#early", "#late"],
};
const orchard = {
  luna: ["[data-time='100']", "[data-time='930']"],
  terra: ["[data-time='0']", "[data-time='100']"],
  astra: ["nav button:nth-child(2)", "nav button:nth-child(5)"],
};
const extendedOrchard = {
  luna: {
    buttons: ["[data-stage='0']", "[data-stage='3']"],
    wait: 1750,
  },
  terra: {
    buttons: ["[data-stage='0']", "[data-stage='3']"],
    wait: 1500,
  },
  sol: {
    buttons: ["footer button:nth-of-type(1)", "footer button:nth-of-type(4)"],
    wait: 2000,
  },
  astra: {
    buttons: [".bar button:nth-of-type(2)", ".bar button:nth-of-type(5)"],
    wait: 1800,
  },
};
const storm = {
  // Terra has only After and During. There is no separate Before button.
  terra: { buttons: ["#clear", "#storm"] },
  sol: {
    buttons: ['nav button:text-is("Before")', 'nav button:text-is("Rain")'],
  },
  astra: {
    buttons: [
      'footer button:text-is("Before")',
      'footer button:text-is("Storm")',
    ],
  },
};
const reef = {
  luna: { buttons: ["[data-station='1']", "[data-station='2']"], wait: 2500 },
  terra: { buttons: ["#edge", "#lagoon"], wait: 3500 },
  sol: { range: "#cross", wait: 2500 },
  astra: {
    buttons: ["nav button:first-child", "nav button:last-child"],
    wait: 5700,
  },
};
export function stagePlan(id) {
  const [prompt, model, iteration] = id.split("/");
  if (!Object.hasOwn(forest, model)) return null;
  if (iteration === "02" && prompt === "263") return extendedOrchard[model];
  if (iteration !== "01") return null;
  switch (prompt) {
    case "261":
      return {
        buttons: forest[model],
        fixed: true,
        wait: model === "luna" ? 1400 : 1150,
      };
    case "262":
      return {
        range: ["luna", "sol"].includes(model) ? "#light" : "#glow",
        brighter: true,
        wait: 1150,
      };
    case "263":
      if (!orchard[model]) return null;
      return {
        buttons: orchard[model],
        wait: ["luna", "terra"].includes(model) ? 1700 : 1600,
      };
    case "264":
      return { range: "#tide", wait: 1150 };
    case "266":
      return { ...reef[model], crossing: true };
    case "272":
      return storm[model] ? { ...storm[model], fixed: true, wait: 1050 } : null;
    default:
      return null;
  }
}

function luma(pixels) {
  if (!pixels?.length || pixels.length % 4) return NaN;
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4)
    sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
  return sum / (pixels.length / 4);
}

// A second low reading gives an indication of background motion during a run.
export function assessStages(plan, samples) {
  const [first, second, repeat] = samples;
  const change = rgbChange(first?.pixels, second?.pixels);
  const restore = rgbChange(first?.pixels, repeat?.pixels);
  const light = samples.map((s) => luma(s?.pixels));
  const camera = [second, repeat].map((s) => poseChange(first?.pose, s?.pose));
  const values = samples.map((s) => s?.setting);
  const controls =
    values.length === 3 &&
    values.every((v) => typeof v === "string" && v.length > 0) &&
    values[0] !== values[1] &&
    values[0] === values[2];
  const stable = camera.every(
    (d) => d && d.distance < 0.05 && d.radians < 0.05,
  );
  const visible =
    Number.isFinite(change) &&
    Number.isFinite(restore) &&
    change > 2.5 &&
    change > restore * 1.35;
  const brighter = light[0] > 1 && light[1] - light[0] > 1.5;
  const crossed = camera[0]?.distance > 1 && camera[1]?.distance < 0.5;
  const passed =
    controls &&
    visible &&
    light.every(Number.isFinite) &&
    (!plan.fixed || stable) &&
    (!plan.crossing || crossed) &&
    (!plan.brighter || brighter);
  const round = (n) => (Number.isFinite(n) ? Number(n.toFixed(3)) : null);
  return {
    stages: passed ? "passed" : "inconclusive",
    values,
    change: round(change),
    restore: round(restore),
    luma: light.map(round),
    camera,
    meshes: samples.map((s) => s?.meshes ?? null),
    collapsedInstances: samples.map((s) => s?.collapsedInstances ?? null),
  };
}

// Some worlds hide a fruit or petal by collapsing its instance to a point.
// Keep this as a separate observation. It cannot establish visibility on screen.
export function sceneSample() {
  const scene = window.__renderfolioScene;
  let meshes = 0,
    collapsedInstances = 0;
  scene?.traverseVisible((o) => {
    if (!o.isMesh) return;
    if (!o.isInstancedMesh) {
      meshes++;
      return;
    }
    meshes += o.count;
    const array = o.instanceMatrix?.array;
    if (!array || array.length < o.count * 16) {
      collapsedInstances = null;
      return;
    }
    if (collapsedInstances === null) return;
    for (let i = 0; i < o.count * 16; i += 16) {
      // Translation is in the fourth column and does not affect scale.
      if (
        array[i] === 0 &&
        array[i + 1] === 0 &&
        array[i + 2] === 0 &&
        array[i + 4] === 0 &&
        array[i + 5] === 0 &&
        array[i + 6] === 0 &&
        array[i + 8] === 0 &&
        array[i + 9] === 0 &&
        array[i + 10] === 0
      )
        collapsedInstances++;
    }
  });
  return {
    pose: window.__renderfolioPose,
    meshes: scene ? meshes : null,
    collapsedInstances: scene ? collapsedInstances : null,
  };
}

export async function exerciseStages(page, view, plan) {
  const samples = [];
  for (const i of [0, 1, 0]) {
    let setting;
    if (plan.range) {
      const slider = view.locator(plan.range);
      await slider.press(i ? "End" : "Home");
    } else {
      setting = plan.buttons[i];
      await view.locator(setting).click();
    }
    await page.waitForTimeout(plan.wait);
    if (plan.range) setting = await view.locator(plan.range).inputValue();
    const state = await view.evaluate(sceneSample);
    const jpeg = await page.screenshot({
      type: "jpeg",
      quality: 84,
      timeout: 45000,
    });
    const pixels = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = "data:image/jpeg;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 36;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 90, 70, 780, 380, 0, 0, 64, 36);
      return Array.from(ctx.getImageData(0, 0, 64, 36).data);
    }, jpeg.toString("base64"));
    samples.push({ ...state, pixels, setting });
  }
  return assessStages(plan, samples);
}

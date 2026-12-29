// Run from the repository root. Only the original, archived Run 1 interfaces
// have known selectors. Each entry names result canvases and any UI actions
// needed to reveal the result. A pair denotes a keyboard action on a slider.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { replayInputs, engine } from "./replay-inputs.mjs";
import { sceneMotion } from "./panel-motion.mjs";
import { browserArgs } from "./browser-args.mjs";
import {
  side,
  edits,
  panorama,
  exposure,
  rail,
  rain,
  bicycle,
  rug,
} from "./image-measures.mjs";

const home = (s) => [s, "Home"];
const end = (s) => [s, "End"];
const specs = {
  325: {
    luna: ["scene", home("#mix")],
    terra: ["result", home("#slider")],
    sol: ["preview", end("#mix")],
    astra: ["result", "#wipe", home("#amount")],
  },
  326: {
    luna: ["output", home("#split")],
    terra: ["after", home("#range")],
    sol: ["result", end("#compare")],
    astra: ["after", "#split", home("#wipe")],
  },
  327: {
    luna: ["preview leftThumb rightThumb", "#showGuide", home("#split")],
    terra: ["result viewA viewB", home("#slider")],
    sol: ["photo left right", "#guide", end("#compare")],
    astra: ["pano left right", "#toggle"],
  },
  328: {
    luna: ["resultCanvas sourceCanvas darkPreview brightPreview"],
    terra: ["result source"],
    sol: ["merged source dark bright"],
    astra: ["merged source dark bright"],
  },
  329: {
    luna: ["view", "[data-mode=result]"],
    terra: ["after", home("#slider")],
    sol: ["result", "[data-mode=result]"],
    astra: ["after", "[data-view=single]"],
  },
  330: {
    luna: ["@write", "[data-mode=result]"],
    terra: ["after", home("#compare")],
    sol: ["after", home("input[type=range]")],
    astra: ["after", "#split", home("#range")],
  },
  331: {
    luna: ["result", home("#compare")],
    terra: ["scene", home("#compare"), "#native"],
    sol: ["scene", "#result", "#scale"],
    astra: ["scene", "#scale"],
  },
  332: {
    luna: ["@write", { select: "#zoom", value: "1" }, "[data-mode=alpha]"],
    terra: ["view", "[data-mode=alpha]"],
    sol: ["view", home("#split"), "#alpha"],
    astra: ["result", "#native", "#alpha"],
  },
  333: {
    luna: ["scene", "[data-mode=source]", "[data-zoom=native]"],
    terra: ["after", home("#slider")],
    sol: ["after", "#processed"],
    astra: ["result", "#split", home("input[type=range]")],
  },
};

const ids =
  process.argv.length > 2 ? process.argv.slice(2) : Object.keys(specs);
assert(
  ids.every((n) => Object.hasOwn(specs, n)),
  "Available prompts: " + Object.keys(specs).join(", "),
);
const versions = {
  luna: "gpt-6-luna",
  terra: "gpt-6.1-terra",
  sol: "gpt-6.2-sol",
  astra: "gpt-6.3-astra",
};

// Observe readiness and intermediate results that have no dedicated
// visible canvas. Terra draws guides over its panorama. Luna draws its rain
// result on a variable-size display canvas after writing a full-size panel.
// Its bicycle tool draws the matte from another canvas at 1:1. Read the
// input to that draw before the browser resamples it at fractional offsets.
function observe({ task, model, side }) {
  if (window === window.top) return;
  const proto = CanvasRenderingContext2D.prototype;
  const draw = proto.drawImage;
  proto.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args);
    if (
      image instanceof HTMLImageElement &&
      image.naturalWidth === 4 * side &&
      image.naturalHeight === 3 * side
    )
      window.__panelReady = true;
    if (
      task === "332" &&
      model === "luna" &&
      this.canvas.id === "view" &&
      image instanceof HTMLCanvasElement &&
      image.width === side &&
      image.height === side &&
      args.length === 4 &&
      args[2] === side &&
      args[3] === side &&
      document.querySelector('[data-mode="alpha"][aria-pressed="true"]')
    )
      window.__write = image
        .getContext("2d")
        .getImageData(0, 0, side, side).data;
    return result;
  };
  const guides = task === "327" && model === "terra";
  const buffer = task === "330" && model === "luna";
  if (!guides && !buffer) return;
  const put = proto.putImageData;
  proto.putImageData = function (data, ...args) {
    const result = put.call(this, data, ...args);
    if (
      (buffer || this.canvas.id === "result") &&
      data.width === side &&
      data.height === side
    )
      window.__write = this.getImageData(0, 0, side, side).data;
    return result;
  };
}

async function original(page, url, [row, col]) {
  const b64 = await page.evaluate(
    async ({ url, row, col, side }) => {
      const im = new Image();
      im.src = url;
      await im.decode();
      if (im.naturalWidth !== side * 4 || im.naturalHeight !== side * 3)
        throw Error("Unexpected sheet dimensions");
      const ctx = new OffscreenCanvas(side * 4, side * 3).getContext("2d");
      ctx.drawImage(im, 0, 0);
      const data = ctx.getImageData(
        (col - 1) * side,
        (row - 1) * side,
        side,
        side,
      ).data;
      return new Uint8Array(data.buffer).toBase64();
    },
    { url, row, col, side },
  );
  return Buffer.from(b64, "base64");
}

// The native panel occupies the middle of Luna’s larger room canvas. Confirm
// the exact source crop before reading the same rectangle from the result.
async function centeredRoom(child, source) {
  const readPanel = () =>
    child.evaluate(async (size) => {
      await new Promise((r) => requestAnimationFrame(r));
      const c = document.getElementById("scene");
      const dx = (c.width - size) / 2,
        dy = (c.height - size) / 2;
      if (dx < 0 || dy < 0 || !Number.isInteger(dx) || !Number.isInteger(dy))
        throw Error("Unexpected native offsets");
      const d = c.getContext("2d").getImageData(dx, dy, size, size).data;
      return new Uint8Array(d.buffer).toBase64();
    }, side);
  assert(
    Buffer.from(await readPanel(), "base64").equals(source),
    "Native source does not match the room",
  );
  await child.locator("[data-mode=result]").click();
  return rug(source, Buffer.from(await readPanel(), "base64"));
}

async function replay(
  browser,
  { task, source: html, input: image, run: meta },
  model,
  [canvasIDs, ...actions],
  source,
) {
  assert.equal(meta.model, versions[model]);
  assert.equal(meta.effort, "xhigh");
  assert.equal(meta.limitSeconds, 300);
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    serviceWorkers: "block",
  });
  try {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(60000);
    await page.route("**/*", (route) => route.abort());
    await page.addInitScript(observe, { task: task.id, model, side });
    await page.setContent(
      '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
    );
    const child = page.frames()[1];
    await page.locator("iframe").evaluate(
      (el, html) => {
        el.srcdoc = html;
      },
      frame(html, engine, false, image, task.asset.split("/").at(-1)),
    );
    await child.waitForFunction(() => window.__panelReady);
    for (const action of actions) {
      if (typeof action === "string") await child.locator(action).click();
      else if (Array.isArray(action))
        await child.locator(action[0]).press(action[1]);
      else await child.locator(action.select).selectOption(action.value);
    }
    if (task.id === "333" && model === "luna") {
      const metrics = await centeredRoom(child, source);
      assert.deepEqual(errors, [], meta.id);
      return metrics;
    }
    if (task.id === "331") {
      const metrics = await sceneMotion(child, model, canvasIDs);
      assert.deepEqual(errors, [], meta.id);
      return metrics;
    }
    const pixels = await child.evaluate(
      async (ids) => {
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        return ids.map((id) => {
          const c = document.getElementById(id);
          const data =
            id === "@write"
              ? window.__write
              : c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
          if (!data) throw Error("Missing captured pixels for " + id);
          return new Uint8Array(data.buffer).toBase64();
        });
      },
      [
        ...canvasIDs.split(" "),
        ...(task.id === "327" && model === "terra" ? ["@write"] : []),
      ],
    );
    assert.deepEqual(errors, [], meta.id);
    const [result, a, b, c] = pixels.map((x) => Buffer.from(x, "base64"));
    switch (task.id) {
      case "327":
        return panorama(source, { result, left: a, right: b, preGuide: c });
      case "328":
        return exposure(source, { result, original: a, dark: b, bright: c });
      case "329":
        return rail(source, result);
      case "330":
        return rain(source, result);
      case "332":
        return bicycle(source, result);
      case "333":
        return rug(source, result);
      default:
        return edits(source, result);
    }
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const id of ids) {
    const runs = replayInputs(
      Object.keys(specs[id]).map((model) => [id, model, "01"].join("/")),
    );
    const { task, input: image } = runs.values().next().value;
    assert.match(task.asset, /^assets\/references\/sheet-[1234]\.png$/);
    const ref = await browser.newPage();
    const panel = id === "325" ? [3, 1] : id === "326" ? [3, 3] : task.panel;
    const source = await original(ref, image, panel);
    await ref.close();
    for (const [model, entry] of Object.entries(specs[id])) {
      try {
        const run = runs.get([id, model, "01"].join("/"));
        const metrics = await replay(browser, run, model, entry, source);
        console.log(JSON.stringify({ id, model, metrics }));
      } catch (e) {
        console.error(id, model, e.message.slice(0, 300));
        process.exitCode = 1;
      }
    }
  }
} finally {
  await browser.close();
}

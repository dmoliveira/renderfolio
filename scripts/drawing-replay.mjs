// Replay recorded gestures on the archived drawing tools, without altering the submissions.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";
import { frame } from "../src/frame.js";
import { vectorChecks, physicsChecks } from "./drawing-metrics.mjs";
import { sourceText } from "../src/source.js";

const read = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const catalog = read("public/catalog.json");
const engine = fs.readFileSync("public/three.js", "utf8");
assert.equal(sha(engine), read("prompts/engine.json").files["three.js"]);
const tool = (key) => '[data-tool="' + key + '"]';
const op = (key) => '[data-op="' + key + '"]';

function vectorControls(id) {
  const defaults = {
    rect: tool("rect"),
    edit: tool("node"),
    layers: ".layer",
    subtract: op("subtract"),
    union: op("union"),
  };
  switch (id) {
    case "086/luna/02":
      return defaults;
    case "086/terra/01":
    case "086/terra/02":
      return { ...defaults, individual: true };
    case "086/sol/02":
      return {
        ...defaults,
        rect: tool("rectangle"),
        edit: tool("points"),
        subtract: op("Subtract"),
        union: op("Union"),
      };
    case "086/astra/02":
      return { ...defaults, subtract: op("1"), union: op("0") };
    case "086/sol/01":
      return {
        rect: '#tools button:text-is("Rectangle")',
        edit: '#tools button:text-is("Points")',
        layers: "#layers button",
        subtract: '#ops button:text-is("Subtract")',
        union: '#ops button:text-is("Union")',
        preserve: true,
      };
    case "086/astra/01":
      return {
        rect: "#tRectangle",
        edit: "#tPoints",
        layers: "#list [data-row]",
        subtract: '#bools [title="Subtract"]',
        union: '#bools [title="Union"]',
      };
    default:
      throw Error("No recorded vector controls for " + id);
  }
}

// Sample the browser's composited output so Canvas and SVG use the same test.
async function sample(page, label, { box, points }, save) {
  await page.mouse.move(92, 425);
  await page.waitForTimeout(300);
  const png = await page.screenshot({ type: "png", timeout: 45000 });
  if (save) save(label, png);
  return page.evaluate(
    async ({ png, points, box }) => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const c = document.createElement("canvas");
      if (box) {
        c.width = 144;
        c.height = 81;
        const ctx = c.getContext("2d");
        ctx.drawImage(image, ...box, 0, 0, c.width, c.height);
        return Array.from(ctx.getImageData(0, 0, c.width, c.height).data);
      }
      c.width = image.width;
      c.height = image.height;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const result = {};
      for (const [name, [x, y]] of Object.entries(points)) {
        const data = ctx.getImageData(x - 5, y - 5, 11, 11).data;
        result[name] = [0, 1, 2].map((k) =>
          Math.round(
            data.reduce((sum, v, i) => sum + (i % 4 === k ? v : 0), 0) / 121,
          ),
        );
      }
      return result;
    },
    { png: png.toString("base64"), points, box },
  );
}

async function vector({ id, press, click, drag, view, page, save }) {
  const ui = vectorControls(id);
  // One editor has no clear command. Use a free area left of the illustration.
  const [x, y, u, v, X, Y, a, b] = ui.preserve
    ? [129, 268, 216, 351, 251, 398, 180, 310]
    : [220, 155, 460, 313, 574, 375, 360, 230];
  // Keep the three probes on the overlap midline. The left probe must
  // stay inside the sloped edge even after the upper corner moves.
  const mid = (b + v) >> 1;
  const points = {
    left: [a - Math.floor((a - x) / 3), mid],
    right: [(X + u) >> 1, mid],
    overlap: [(a + u) >> 1, mid],
    corner: [x + 18, y + 17],
  };
  const observations = {};
  const layers = view.locator(ui.layers);
  async function capture(name) {
    const samples = await sample(page, name, { points }, save);
    observations[name] = { samples, layers: await layers.count() };
  }
  await page.mouse.click(316, 275);
  if (ui.individual) {
    const n = await layers.count();
    for (let i = 0; i < n; i++) {
      await layers.first().click();
      await press("Delete");
    }
  } else if (!ui.preserve) {
    await press("Control+a");
    await press("Delete");
  }
  await capture("empty");
  await click(ui.rect);
  await drag(x, y, u, v);
  await click(ui.rect);
  await drag(X, Y, a, b);
  if (ui.individual || ui.preserve) {
    await layers.nth(1).click({ modifiers: ["Shift"] });
  } else await press("Control+a");
  await capture("two");
  await click(ui.subtract);
  await capture("cut");
  await click("#undo");
  await capture("undo");
  await click(ui.union);
  await capture("union");
  await click(ui.edit);
  await capture("before");
  await drag(x, y, x + (ui.preserve ? 40 : 70), y + (ui.preserve ? 42 : 65));
  await capture("point");
  await click("#undo");
  await capture("restored");
  return { observations, checks: vectorChecks(observations) };
}

// Physics cases use the application's own controls and a canvas-only crop.
function physicsControls(id) {
  const defaults = {
    clear: "#clear",
    play: "#play",
    reset: "#reset",
    rect: tool("box"),
    move: tool("select"),
    link: tool("link"),
  };
  switch (id) {
    case "119/luna/02":
      return {
        ...defaults,
        play: "#run",
        clear: null,
        erase: tool("erase"),
        link: tool("spring"),
        twoClicks: true,
      };
    case "119/sol/02":
      return {
        ...defaults,
        play: "#run",
        rect: "#box",
        move: "#select",
        link: "#spring",
      };
    case "119/astra/02":
      return {
        ...defaults,
        play: "#run",
        clear: "#scenes",
        blank: 'button:text-is("Blank canvas")',
        link: tool("spring"),
      };
    case "119/terra/01":
      return {
        ...defaults,
        clear: null,
        link: tool("spring"),
        twoClicks: true,
      };
    case "119/terra/02":
      return {
        ...defaults,
        twoClicks: true,
        centers: [455, 235, 645, 235],
        box: [370, 175, 370, 240],
      };
    case "119/sol/01":
      return {
        ...defaults,
        rect: '#tools button:text-is("Box")',
        move: '#tools button:text-is("Move")',
        link: '#tools button:text-is("Spring")',
      };
    case "119/astra/01":
      return {
        ...defaults,
        clear: 'button[title="Clear"]',
        rect: 'button[title="Box"]',
        move: 'button[title="Select"]',
        link: 'button[title="Spring"]',
      };
    default:
      throw Error("No recorded physics controls for " + id);
  }
}
async function physics({ id, page, press, click, drag, save }) {
  const ui = physicsControls(id);
  if (ui.clear) {
    await click(ui.clear);
    if (ui.blank) await click(ui.blank);
  } else if (ui.erase) {
    await click(ui.erase);
    // Remove movable demo objects and leave the editor's fixed floor.
    for (const [x, y] of [
      [618, 280],
      [431, 319],
      [431, 358],
      [407, 407],
      [454, 407],
      [539, 412],
      [187, 330],
      [245, 378],
    ])
      await page.mouse.click(x, y);
    await click(ui.move);
  } else {
    // The original Terra editor has per-object deletion instead of Clear.
    await click(ui.move);
    for (const [x, y] of [
      [294, 260],
      [365, 239],
      [438, 274],
      [507, 230],
      [540, 322],
      [290, 357],
      [497, 371],
    ]) {
      await page.mouse.click(x, y);
      await press("Delete");
    }
  }
  const box = ui.box || [210, 165, 370, 240];
  const frames = {};
  const capture = async (label) => {
    frames[label] = await sample(page, label, { box }, save);
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const deselect = async () => {
    await click(ui.move);
    await page.mouse.click(box[0] + 30, box[1] + 7);
  };
  const add = async (x, y) => {
    await click(ui.rect);
    await drag(x - 36, y - 31, x + 36, y + 31);
    await deselect();
  };
  const [x, y, X, Y] = ui.centers || [295, 225, 485, 225];
  await wait(1900);
  await capture("empty");
  await add(x, y);
  await add(X, Y);
  await capture("shapes");
  await click(ui.link);
  if (ui.twoClicks) {
    await page.mouse.click(x, y);
    await page.mouse.click(X, Y);
  } else await drag(x, y, X, Y);
  await deselect();
  await wait(1900);
  await capture("rest");
  const play = async () => {
    await click(ui.play);
    await wait(750);
    await capture("run");
    await click(ui.play);
    await wait(350);
    await capture("paused");
    await wait(850);
    await capture("still");
  };
  await play();
  await click(ui.reset);
  await wait(600);
  await capture("reset");
  // Repeat with a paused edit. Report this separately from simple reset.
  await click(ui.play);
  await wait(1250);
  await click(ui.play);
  await wait(350);
  await capture("editingPause");
  await wait(650);
  await capture("beforeEdit");
  await add((x + X) / 2, y);
  await wait(1900);
  await capture("edited");
  await click(ui.reset);
  await wait(600);
  await capture("resetEdited");
  await wait(1000);
  await capture("settled");
  return physicsChecks(frames);
}

export async function replay(browser, id, save) {
  assert(
    /^(086|119)\/(luna|terra|sol|astra)\/0[12]$/.test(id),
    "Expected a drawing run ID",
  );
  const [number, model] = id.split("/");
  const task = catalog.prompts.find((t) => t.id === number);
  const entry = catalog.runs.find((r) => r.id === id);
  assert(
    entry && !entry.missing && !entry.test?.errors,
    "No verified result for " + id,
  );
  assert(task.controls && !task.asset);
  const prefix = "public/runs/" + id + "/";
  const source = sourceText(read(prefix + "source.json"));
  const brief = fs.readFileSync("prompts/" + number + ".md", "utf8");
  const rules = fs.readFileSync(
    "prompts/benchmark" + (id.endsWith("/02") ? "-10m" : "") + ".md",
    "utf8",
  );
  for (const meta of [entry, read(prefix + "metadata.json")]) {
    assert.equal(meta.id, id);
    assert.equal(meta.sha256, sha(source));
    assert.equal(meta.engineHash, sha(engine));
    assert.equal(meta.promptHash, sha(brief + "\n" + rules));
  }
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 1,
  });
  const result = {
    id: number,
    model,
    run: id,
    sha256: entry.sha256,
    testedAt: new Date().toISOString(),
    errors: [],
    checks: [],
  };
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => result.errors.push(e.message.slice(0, 180)));
  try {
    await page.route("**/*", (route) => route.abort());
    await page.setContent(
      '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
    );
    await page.locator("iframe").evaluate(
      (el, html) => {
        el.srcdoc = html;
      },
      frame(source, engine, true),
    );
    const view = page.frames()[1];
    await view.locator("body").waitFor({ state: "attached" });
    await page.waitForTimeout(1200);
    const click = (selector) => view.locator(selector).first().click();
    const press = (key) => page.keyboard.press(key);
    async function drag(x, y, X, Y) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      try {
        await page.mouse.move(X, Y, { steps: 14 });
      } finally {
        await page.mouse.up();
      }
    }
    const run = number === "086" ? vector : physics;
    const { checks, ...details } = await run({
      id,
      click,
      press,
      drag,
      view,
      page,
      save,
    });
    Object.assign(result, details);
    for (const [name, status] of Object.entries(checks)) {
      result.checks.push({ name, status, testedAt: result.testedAt });
    }
  } catch (e) {
    result.exception = e.message
      .split("\n")
      .slice(0, 3)
      .join(" ")
      .slice(0, 280);
  } finally {
    await page.close();
  }
  if (result.errors.length || result.exception) {
    for (const check of result.checks) check.status = "inconclusive";
  }
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv.slice(2);
  assert(ids.length, "Supply a drawing run ID such as 086/luna/02");
  const browser = await chromium.launch({
    args: [...browserArgs, "--mute-audio"],
  });
  try {
    for (const id of ids) {
      const result = await replay(browser, id);
      console.log(JSON.stringify(result));
      if (result.errors.length || result.exception) process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

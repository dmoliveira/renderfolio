// Keep the reference answers outside the frame. Call each program through its
// published interface. Model-specific adapters only convert arguments and
// normalize return values, never fill in missing cells or repair wrong times.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { replayInputs, engine } from "./replay-inputs.mjs";
import { browserArgs } from "./browser-args.mjs";
import { calendarCases, tileCases, summarizeCases } from "./boundary-cases.mjs";

function evaluateCalendar({ model, inputs }) {
  const api =
    model === "terra"
      ? window.nextCalendarDay
      : model === "luna"
        ? window.DateParser?.nextDay
        : window.nextDay;
  if (typeof api !== "function") throw Error("Missing calendar function");
  return inputs.map(({ start, local }) => {
    try {
      if (model === "terra") return api(local).end;
      const answer = api(new Date(start));
      return answer instanceof Date ? +answer : "No Date returned";
    } catch (e) {
      return e.name;
    }
  });
}
function evaluateGrid({ model, inputs }) {
  const api = window.TileCollision;
  function cells(box) {
    if (model === "luna") {
      const [x, y, w, h] = box;
      return api.tilesFor({ x, y, w, h }).map(({ x, y }) => [x, y]);
    }
    if (model === "terra") return api.tilesInRange(api.tileRange(...box));
    if (model === "astra") return window.tilesForBox(...box);
    const range = api.bounds(...box);
    if (range === null) return [];
    const { minX, minY, maxX, maxY } = range;
    if (
      ![minX, minY, maxX, maxY].every(Number.isSafeInteger) ||
      Math.max(maxX - minX, maxY - minY) > 32
    )
      throw Error("Unexpected bounds");
    const result = [];
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) result.push([x, y]);
    return result;
  }
  if (
    (model === "astra" && typeof window.tilesForBox !== "function") ||
    (model !== "astra" && !api)
  )
    throw Error("Missing tile function");
  return inputs.map((box) => {
    try {
      const result = cells(box);
      if (
        !result.every(
          (pair) => pair.length === 2 && pair.every(Number.isSafeInteger),
        )
      )
        return "Invalid tile indices";
      return result.sort(([a, b], [c, d]) => b - d || a - c);
    } catch (e) {
      return e.name;
    }
  });
}

const ids = process.argv.length > 2 ? process.argv.slice(2) : ["807", "811"];
assert(
  ids.every((id) => /^(807|811)(\/(luna|terra|sol|astra)\/01)?$/.test(id)),
  "Use 807, 811 or a Run 1 selector like 807/sol/01",
);
const runs = replayInputs(
  ids.flatMap((id) =>
    id.includes("/")
      ? [id]
      : ["luna", "terra", "sol", "astra"].map((m) => [id, m, "01"].join("/")),
  ),
);
const cached = new Map();

async function check(browser, { run, task, source }, timezoneId) {
  assert(!task.asset && run.effort === "xhigh" && run.limitSeconds === 300);
  const model = run.id.split("/")[1],
    calendar = task.id === "807";
  if (!cached.has(task.id))
    cached.set(task.id, calendar ? calendarCases() : tileCases());
  const cases = cached.get(task.id);
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    timezoneId,
    serviceWorkers: "block",
  });
  try {
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
    await page.route("**/*", (route) => route.abort());
    await page.setContent(
      '<style>*{border:0;margin:0}</style><iframe width="960" height="540" sandbox="allow-scripts"></iframe>',
    );
    const child = page.frames()[1];
    await page.locator("iframe").evaluate(
      (el, document) => {
        el.srcdoc = document;
      },
      frame(source, engine),
    );
    await child.waitForFunction(
      () =>
        location.href === "about:srcdoc" && document.readyState === "complete",
    );
    assert.equal(
      await child.evaluate(
        () => Intl.DateTimeFormat().resolvedOptions().timeZone,
      ),
      timezoneId,
    );
    const actual = [];
    for (let i = 0; i < cases.length; i += 128) {
      const inputs = cases
        .slice(i, i + 128)
        .map(({ box, start, local }) => (calendar ? { start, local } : box));
      actual.push(
        ...(await child.evaluate(calendar ? evaluateCalendar : evaluateGrid, {
          model,
          inputs,
        })),
      );
    }
    assert.deepEqual(errors, [], run.id);
    const groups = summarizeCases(cases, actual, (item) =>
      model === "terra" && item.group === "gap" ? "RangeError" : item.expected,
    );
    return { id: run.id, sha256: run.sha256, timezoneId, groups };
  } finally {
    await page.close();
  }
}
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const [id, entry] of runs) {
    const zones = entry.task.id === "807" ? ["UTC", "Asia/Tokyo"] : ["UTC"];
    for (const zone of zones) {
      try {
        console.log(JSON.stringify(await check(browser, entry, zone)));
      } catch (e) {
        console.error(id, zone, e.message.slice(0, 300));
        process.exitCode = 1;
      }
    }
  }
} finally {
  await browser.close();
}

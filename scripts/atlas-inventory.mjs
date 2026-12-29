// Read the actual inventory shown by each Run 1 submission. Some masks are
// drawn through a clip path and are missing from a trace of rectangle writes.
import { atlasMetrics } from "./atlas-metrics.mjs";
export function inventoryMetrics({ width, height, percent, frames }, passes) {
  if (!Array.isArray(frames) || frames.length < 2 || frames.length > 512)
    throw RangeError("Invalid inventory");
  const valid = ({ x, y, w, h }) =>
    [x, y, w, h].every(Number.isSafeInteger) &&
    x >= 0 &&
    y >= 0 &&
    w > 0 &&
    h > 0 &&
    x + w <= 1536 &&
    y + h <= 1024;
  const key = ({ x, y, w, h }) => [x, y, w, h].join(",");
  const layout = atlasMetrics(
    width,
    height,
    frames.map((f) => f.atlas),
  );
  const listed = new Set(frames.map((f) => key(f.atlas)));
  const observed = passes
    .filter((p) => p.width === width && p.height === height && !p.truncated)
    .map((p) => new Set(p.items.map(key)));
  const matched = Math.max(
    0,
    ...observed.map((s) => [...listed].filter((k) => s.has(k)).length),
  );
  return {
    ...layout,
    matched,
    distinctSources: new Set(frames.map((f) => key(f.source))).size,
    validSources: frames.filter(
      (f) =>
        valid(f.source) && f.atlas.w === f.source.w && f.atlas.h === f.source.h,
    ).length,
    validPivots: frames.filter(
      ({ source: s, pivot: p }) =>
        Number.isFinite(p?.x) &&
        Number.isFinite(p.y) &&
        p.x >= 0 &&
        p.y >= 0 &&
        p.x <= s.w &&
        p.y <= s.h,
    ).length,
    percent,
    consistent:
      Number.isFinite(percent) &&
      layout.waste !== null &&
      Math.abs(layout.waste - percent) <= 0.0500001,
  };
}
export async function readInventory(view, model, passes) {
  let frames = [];
  const header = await view.evaluate((sol) => {
    const text = (s) => document.querySelector(s).textContent;
    const [width, height] = text(sol ? "#atlas small" : "#size")
      .match(/\d+/g)
      .map(Number);
    const count = Number(text(sol ? "#stats b" : "#count").match(/\d+/)[0]);
    const percent = parseFloat(text(sol ? ".waste" : "#waste"));
    return { width, height, count, percent };
  }, model === "sol");
  if (!Number.isInteger(header.count) || header.count < 2 || header.count > 128)
    throw Error("Unexpected atlas inventory size");
  if (model === "astra") {
    await view.locator("#data").click();
    const json = JSON.parse(await view.locator("#json").inputValue());
    await view.locator("#close").click();
    frames = json.frames;
  } else {
    const rows = [];
    if (model === "sol") {
      for (let i = 0; i < header.count; i++) {
        rows.push(
          await view.evaluate(() =>
            ["#rect", "#packed", "#pivot"].map(
              (s) => document.querySelector(s).textContent,
            ),
          ),
        );
        await view.locator("#next").click();
      }
    } else {
      rows.push(
        ...(await view
          .locator("#rows tr")
          .evaluateAll((rows) =>
            rows.map((row) =>
              [...row.cells].slice(1, 4).map((c) => c.textContent),
            ),
          )),
      );
    }
    frames = rows.map((row) => {
      const [[x, y, w, h], [u, v, dw = w, dh = h], [px, py]] = row.map((t) =>
        t.match(/-?\d+(?:\.\d+)?/g).map(Number),
      );
      return {
        source: { x, y, w, h },
        atlas: { x: u, y: v, w: dw, h: dh },
        pivot: { x: px, y: py },
      };
    });
  }
  const summary = inventoryMetrics({ ...header, frames }, passes);
  return { ...summary, reportedCount: header.count, frames };
}

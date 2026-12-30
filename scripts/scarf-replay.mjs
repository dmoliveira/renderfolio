import { poses } from "./scarf-points.mjs";
import { locatePose, scarfMetrics } from "./scarf-metrics.mjs";
import { createHash } from "node:crypto";

// The four Run 1 viewers draw original first and recolored second. Observe
// their 1:1 canvas inputs only, before clipping, stacking or display zoom.
export function observePairs(model) {
  if (window === window.top || window.__poseCount) return;
  const proto = CanvasRenderingContext2D.prototype;
  const draw = proto.drawImage;
  const targets = {
    luna: "#preview",
    terra: "#original,#processed",
    sol: "#stage canvas",
    astra: "#view",
  };
  const inputs = [];
  const crops = new WeakMap();
  let serial = 0;
  proto.drawImage = function (image, ...args) {
    const res = draw.call(this, image, ...args);
    if (
      args.length === 8 &&
      image instanceof HTMLImageElement &&
      image.naturalWidth === 1536 &&
      image.naturalHeight === 1024
    ) {
      const [x, y, w, h, dx, dy, dw, dh] = args;
      if (
        dx === 0 &&
        dy === 0 &&
        w === dw &&
        h === dh &&
        w === this.canvas.width &&
        h === this.canvas.height &&
        this.getTransform().isIdentity
      )
        crops.set(this.canvas, { x, y, w, h });
    }
    if (
      this.canvas.isConnected &&
      this.canvas.matches(targets[model]) &&
      image instanceof HTMLCanvasElement &&
      image.width <= 180 &&
      image.height <= 120
    ) {
      inputs.push(image);
      if (inputs.length > 2) inputs.shift();
      serial++;
    }
    return res;
  };
  window.__poseCount = () => serial;
  window.__posePair = () =>
    inputs.map((c) => {
      const data = c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height).data;
      return {
        w: c.width,
        h: c.height,
        crop: crops.get(c),
        rgba: new Uint8Array(data.buffer).toBase64(),
      };
    });
}

const hash = (data) => createHash("sha256").update(data).digest("hex");
const colors = ["#7b31dc", "#24dd85"];
export async function checkScarf(view, model, snap = async () => {}) {
  await view.evaluate(observePairs, model);
  // Terra replaces the entire strip on every animation tick. Pause before
  // selecting a dot so the pointer addresses the same control on mouseup.
  if (
    model === "terra" &&
    (await view.locator("#play").getAttribute("aria-label")) ===
      "Pause animation"
  )
    await view.locator("#play").click();
  const records = [];
  const seen = new Map();
  for (const [swatch, color] of colors.entries()) {
    const picker = view.locator(model === "astra" ? "#pick" : "#custom");
    await picker.evaluate((el, rgb) => {
      el.value = rgb;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, color);
    if ((await picker.inputValue()).toLowerCase() !== color)
      throw Error("Color control did not accept " + color);
    for (const [cycle, count] of [
      ["run", 8],
      ["jump", 6],
    ]) {
      for (let n = 0; n < count; n++) {
        const before = await view.evaluate(() => window.__poseCount());
        if (!n)
          await view
            .locator(
              model === "terra" ? "[data-cycle=" + cycle + "]" : "#" + cycle,
            )
            .click();
        if (model === "luna") {
          if (n) await view.locator("#next").click();
        } else
          await view
            .locator(model === "terra" ? ".frame-dot" : "#frames button")
            .nth(n)
            .click();
        await view.waitForFunction(
          (old) => window.__poseCount() >= old + 2,
          before,
        );
        const [a, b] = await view.evaluate(() => window.__posePair());
        const label = (cycle === "run" ? "Run " : "Jump ") + (n + 1);
        if (!a || !b || a.w !== b.w || a.h !== b.h)
          throw Error("Unpaired draw at " + label);
        const original = Buffer.from(a.rgba, "base64"),
          treated = Buffer.from(b.rgba, "base64");
        // An exact observed 1:1 read can disambiguate two adjacent rows
        // when the extraction has erased one of the four control points.
        const measured = locatePose(a.w, a.h, original);
        const direct =
          measured || !a.crop ? null : scarfMetrics(a.crop, original, treated);
        const rect =
          measured ??
          (direct
            ? {
                ...a.crop,
                name: direct.name,
                anchors: direct.controls,
                method: "sheet",
              }
            : null);
        const metrics =
          rect?.name === label ? scarfMetrics(rect, original, treated) : null;
        const row = { label, color, rect, metrics };
        if (metrics) {
          if (!swatch)
            seen.set(label, {
              input: hash(original),
              treated,
              changed: metrics.scarfChanged,
            });
          else {
            const prior = seen.get(label);
            if (prior && prior.input === hash(original)) {
              row.response = prior.changed && metrics.scarfChanged;
              const values = metrics.points.find((p) => p.key === "scarf");
              const sample = scarfChange(rect, prior.treated, treated);
              row.paletteShift = sample;
              row.response = row.response && values.visible && sample > 18;
            }
          }
        }
        if (n === 2) await snap(cycle + (swatch ? "-green" : "-violet"));
        records.push(row);
      }
    }
  }
  return records;
}

function scarfChange(rect, a, b) {
  const [x, y] = poses.find((p) => p.name === rect.name).samples[0];
  const i = 4 * ((y - rect.y) * rect.w + x - rect.x);
  return Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - b[i + k])));
}

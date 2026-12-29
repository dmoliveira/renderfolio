// The offsets refer to the bottom edge of a pixel row. Requiring two pixels
// on that row avoids attributing ground contact to one isolated speck.
export function bottomEdge(pixels, width, height, threshold) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width * height * 4 !== pixels.length ||
    !Number.isInteger(threshold) ||
    threshold < 1 ||
    threshold > 255
  )
    throw RangeError("Invalid alpha mask");
  for (let y = height - 1; y >= 0; y--) {
    let n = 0;
    for (let x = 0; x < width; x++)
      if (pixels[4 * (y * width + x) + 3] >= threshold && ++n === 2)
        return y + 1;
  }
  return null;
}

export function verticalSpan(points) {
  if (
    !points.length ||
    points.some(
      ({ y, scale }) =>
        !Number.isFinite(y) || !Number.isFinite(scale) || scale <= 0,
    )
  )
    return null;
  const values = points.map(({ y }) => y);
  const range = Math.max(...values) - Math.min(...values);
  const common = points.every(
    (v) => Math.abs(v.scale - points[0].scale) < 1e-6,
  );
  return { canvas: range, source: common ? range / points[0].scale : null };
}

// Limit this check to selected sprite draws in the two default comparison
// lanes. Every control must produce a new pair with identical source pixels.
export function observeWalk({ model }) {
  if (window === window.top) return;
  const proto = CanvasRenderingContext2D.prototype,
    draw = proto.drawImage;
  let active = false,
    pair = {};
  const scratch = document.createElement("canvas");
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  const names = {
    luna: ["originalCanvas", "alignedCanvas"],
    terra: ["original", "aligned"],
    sol: ["Unaligned walk cycle", "Ground-aligned walk cycle"],
  };
  window.__walkBegin = () => {
    active = true;
    pair = {};
  };
  window.__walkPair = () => pair;
  proto.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args);
    if (
      !active ||
      !this.canvas.isConnected ||
      !(image instanceof HTMLCanvasElement)
    )
      return result;
    const t = this.getTransform();
    const [sx, sy, w, h] =
      args.length === 8 ? args.slice(0, 4) : [0, 0, image.width, image.height];
    const [x, y, dw = w, dh = h] = args.length === 8 ? args.slice(4) : args;
    if (
      ![w, h].every((v) => Number.isInteger(v) && v >= 8 && v <= 128) ||
      ![x, y, dw, dh].every(Number.isFinite) ||
      dw <= 0 ||
      dh <= 0 ||
      t.b !== 0 ||
      t.c !== 0 ||
      t.d <= 0 ||
      t.a <= 0 ||
      this.globalAlpha !== 1
    )
      return result;
    const el = this.canvas;
    let lane;
    if (model === "astra") {
      if (el.id !== "view") return result;
      lane = t.e + t.a * (x + dw / 2) < el.width / 2 ? 0 : 1;
    } else lane = names[model].indexOf(el.id || el.getAttribute("aria-label"));
    if (lane < 0) return result;
    scratch.width = w;
    scratch.height = h;
    draw.call(ctx, image, sx, sy, w, h, 0, 0, w, h);
    const p = ctx.getImageData(0, 0, w, h).data;
    pair[lane ? "aligned" : "original"] = {
      w,
      h,
      top: t.f + t.d * y,
      scale: (t.d * dh) / h,
      rgba: new Uint8Array(p.buffer).toBase64(),
    };
    if (pair.original && pair.aligned) active = false;
    return result;
  };
}

export function compareWalk(pairs) {
  if (
    pairs.length !== 7 ||
    pairs.some(
      ({ original: a, aligned: b }) =>
        !a || !b || a.w !== b.w || a.h !== b.h || a.rgba !== b.rgba,
    )
  )
    throw Error("Expected seven pairs with identical masks");
  const distinct = new Set(pairs.map((p) => p.original.rgba)).size;
  if (distinct !== 7) throw Error("Expected seven distinct walk masks");
  const spans = {};
  for (const threshold of [128, 192]) {
    const edges = pairs.map(({ original: p }) =>
      bottomEdge(Buffer.from(p.rgba, "base64"), p.w, p.h, threshold),
    );
    const lanes = {};
    for (const key of ["original", "aligned"]) {
      const points = pairs.map((pair, i) => ({
        scale: pair[key].scale,
        y:
          edges[i] === null ? null : pair[key].top + edges[i] * pair[key].scale,
      }));
      lanes[key] = verticalSpan(points);
    }
    spans[threshold] = { edges, ...lanes };
  }
  return { distinct, spans };
}

export async function checkWalk(view, model) {
  const selectors = {
    luna: "#frames button",
    terra: "button.frame",
    sol: "button.frame",
    astra: "#frames button",
  };
  if (!Object.hasOwn(selectors, model)) return null;
  const buttons = view.locator(selectors[model]);
  await buttons.nth(6).waitFor();
  if ((await buttons.count()) !== 7)
    throw Error("Unexpected number of walk controls");
  const pairs = [];
  for (let i = 0; i < 7; i++) {
    await buttons
      .nth(i)
      .evaluate((el) =>
        el.addEventListener("click", () => window.__walkBegin(), {
          capture: true,
          once: true,
        }),
      );
    await buttons.nth(i).click();
    await view.waitForFunction(
      () => {
        const p = window.__walkPair();
        return p.original && p.aligned ? true : false;
      },
      null,
      { timeout: 8000 },
    );
    pairs.push(await view.evaluate(() => window.__walkPair()));
  }
  return compareWalk(pairs);
}

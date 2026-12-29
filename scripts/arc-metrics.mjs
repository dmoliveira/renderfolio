import { PNG } from "pngjs";
// Observe the first small putImageData writes. Do not treat every write as
// a separate effect. A player can paste one cutout onto several canvases.
export function observeArcs() {
  if (window === window.top) return;
  const masks = new Map();
  const proto = CanvasRenderingContext2D.prototype,
    write = proto.putImageData;
  let count = 0;
  proto.putImageData = function (arg, ...args) {
    const result = write.call(this, arg, ...args);
    const { data, width: w, height: h } = arg;
    if (count < 32 && w >= 40 && w <= 512 && h >= 40 && h <= 128) {
      count++;
      const key =
        w +
        "x" +
        h +
        "-" +
        new Uint8Array(
          data.buffer,
          data.byteOffset,
          data.byteLength,
        ).toBase64();
      if (masks.has(key)) masks.get(key).copies++;
      else masks.set(key, { w, h, rgba: key.split("-")[1], copies: 1 });
    }
    return result;
  };
  window.__arcMasks = () => ({ count, masks: [...masks.values()] });
}
export function transparency({ w, h, rgba, copies }) {
  const data = Buffer.from(rgba, "base64");
  if (
    ![w, h, copies].every((n) => Number.isSafeInteger(n) && n >= 1) ||
    data.length !== w * h * 4
  )
    throw RangeError("Invalid frame dimensions");
  let partial = 0,
    opaque = 0,
    clear = 0,
    edge = 0,
    edge128 = 0,
    edge32 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a === 0) clear++;
      else if (a === 255) opaque++;
      else partial++;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        edge++;
        if (a >= 128) edge128++;
        if (a >= 32) edge32++;
      }
    }
  return { w, h, copies, clear, partial, opaque, edge, edge32, edge128 };
}

// In these four submissions masks are written in the same order as the
// source rectangles. All four regions below are covered by every submission.
// Restrict measurements to those common pixels, excluding gaps between cuts.
const shared = [
  [33, 132],
  [139, 229],
  [242, 316],
  [329, 410],
].map(([left, right]) => ({ x: left, y: 834, w: right - left, h: 71 }));
export function measureCommon(sheet, frames, regions = shared) {
  const dark = { n: 0, clear: 0, alpha32: 0 },
    bright = { n: 0, alpha192: 0, opaque: 0 };
  for (const r of regions) {
    if (
      r.x < 0 ||
      r.y < 0 ||
      r.w <= 0 ||
      r.h <= 0 ||
      r.x + r.w > sheet.width ||
      r.y + r.h > sheet.height
    )
      return null;
    const candidates = frames.filter(
      (f) =>
        r.x >= f.x &&
        r.y >= f.y &&
        r.x + r.w <= f.x + f.w &&
        r.y + r.h <= f.y + f.h,
    );
    if (candidates.length !== 1) return null;
    const f = candidates[0];
    if (
      f.data.length !== 4 * f.w * f.h ||
      sheet.data.length !== 4 * sheet.width * sheet.height
    )
      return null;
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        const i = 4 * (y * sheet.width + x),
          red = sheet.data[i],
          g = sheet.data[i + 1],
          b = sheet.data[i + 2];
        const a = f.data[4 * ((y - f.y) * f.w + x - f.x) + 3];
        if (Math.max(red, g, b) <= 50) {
          dark.n++;
          if (a === 0) dark.clear++;
          if (a >= 32) dark.alpha32++;
        }
        if (g >= 180 && b >= 190) {
          bright.n++;
          if (a >= 192) bright.alpha192++;
          if (a === 255) bright.opaque++;
        }
      }
  }
  return { dark, bright };
}
export async function checkArcs(view, input, crops) {
  const { count, masks } = await view.evaluate(() => window.__arcMasks());
  const result = {
    writes: count,
    capped: count === 32,
    unique: masks.map(transparency),
    common: null,
  };
  const rects = crops.filter((v) => v.y >= 815 && v.y < 870 && v.x < 420);
  if (
    count >= 32 ||
    masks.length !== rects.length ||
    masks.some((m, i) => m.w !== rects[i].w || m.h !== rects[i].h)
  )
    return result;
  const sheet = PNG.sync.read(Buffer.from(input.split(",")[1], "base64"));
  result.common = measureCommon(
    sheet,
    rects.map((r, i) => ({ ...r, data: Buffer.from(masks[i].rgba, "base64") })),
  );
  return result;
}

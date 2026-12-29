import { PNG } from "pngjs";
// Match exact RGB for input pixels with alpha ≥ 128. Count alpha changes separately. This handles archived strips whose
// transparent backgrounds or cell spacing differ from the complete sheet.
export function placeCrop(sheet, patch) {
  const { width: W, height: H, pixels: source } = sheet;
  const { width: w, height: h, pixels } = patch;
  if (
    ![W, H, w, h].every((v) => Number.isSafeInteger(v) && v > 0) ||
    w > W ||
    h > H ||
    source.length !== W * H ||
    pixels.length !== w * h
  )
    throw Error("Invalid image dimensions");
  const supported = [];
  for (let i = 0; i < w * h; i++)
    if (pixels[i] >>> 24 >= 128) supported.push(i);
  const result = { w, h, supported: supported.length };
  if (supported.length < 64)
    return { ...result, status: "too few supported pixels" };
  // A candidate translation must match three different supported colors and
  // all 32 samples. A match is published only after comparing every supported
  // pixel. No tolerance, scaling, rotation, or perceptual similarity.
  const test = Array.from(
    { length: 32 },
    (_, i) => supported[Math.floor(((i + 0.5) * supported.length) / 32)],
  );
  if (new Set(test.map((i) => pixels[i] & 0xffffff)).size < 3)
    return { ...result, status: "too few colors" };
  const points = test.map((i) => [
    Math.trunc(i / w) * W + (i % w),
    pixels[i] & 0xffffff,
  ]);
  let found;
  const [index, color] = points[0];
  for (let y = 0; y <= H - h; y++)
    for (let x = 0; x <= W - w; x++) {
      const start = y * W + x;
      if (
        (source[start + index] & 0xffffff) !== color ||
        !points.every(([j, c]) => (source[start + j] & 0xffffff) === c)
      )
        continue;
      if (
        !supported.every(
          (i) =>
            (source[start + Math.trunc(i / w) * W + (i % w)] & 0xffffff) ===
            (pixels[i] & 0xffffff),
        )
      )
        continue;
      if (found) return { ...result, status: "ambiguous" };
      const unchanged = supported.filter(
        (i) => source[start + Math.trunc(i / w) * W + (i % w)] === pixels[i],
      ).length;
      found = { ...result, x, y, unchanged, status: "exact" };
    }
  return found ?? { ...result, status: "unmatched" };
}

// Decode the archived PNG bytes before browser premultiplication can round
// the color of translucent pixels. Ignore unrecognized or oversized strips.
const pngPrefix = "data:image/png;base64,";
function decode(url, w, h) {
  if (
    typeof url !== "string" ||
    !url.startsWith(pngPrefix) ||
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    w < 1 ||
    h < 1 ||
    w > 1536 ||
    h > 1024 ||
    url.length > 5 * 1024 * 1024
  )
    throw Error("Unexpected PNG dimensions or type");
  const bytes = Buffer.from(url.slice(pngPrefix.length), "base64");
  if (
    bytes.length < 33 ||
    bytes.toString("ascii", 12, 16) !== "IHDR" ||
    bytes.readUInt32BE(16) !== w ||
    bytes.readUInt32BE(20) !== h
  )
    throw Error("Mismatched PNG dimensions");
  const { width, height, data } = PNG.sync.read(bytes);
  if (width !== w || height !== h || data.length !== w * h * 4)
    throw Error("Unexpected PNG result");
  const pixels = new Uint32Array(width * height);
  for (let i = 0; i < pixels.length; i++) pixels[i] = data.readUInt32LE(4 * i);
  return { width, height, pixels };
}
export function placeStrips(source, input, strips) {
  if (!strips?.length) return [];
  const sheet = decode(input, 1536, 1024);
  const out = [];
  for (const { url, width, height, boxes } of strips.slice(0, 4)) {
    if (
      typeof url !== "string" ||
      url.length > 2 ** 20 ||
      width > 900 ||
      height > 128 ||
      !source.includes(url)
    )
      continue;
    const strip = decode(url, width, height);
    for (const { x, y, w, h } of boxes.slice(0, 16)) {
      if (
        ![x, y, w, h].every(Number.isInteger) ||
        x < 0 ||
        y < 0 ||
        w < 8 ||
        h < 8 ||
        w > 180 ||
        x + w > width ||
        y + h > height
      )
        continue;
      const pixels = new Uint32Array(w * h);
      for (let row = 0; row < h; row++) {
        const start = (y + row) * width + x;
        pixels.set(strip.pixels.subarray(start, start + w), row * w);
      }
      out.push({
        strip: [width, height],
        cell: { x, y, w, h },
        ...placeCrop(sheet, { width: w, height: h, pixels }),
      });
    }
  }
  return out;
}

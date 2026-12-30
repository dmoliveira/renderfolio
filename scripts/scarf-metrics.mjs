import { poses, sampleNames } from "./scarf-points.mjs";

const delta = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const read = (data, i) => Array.from(data.subarray(i, i + 4));
const validBuffer = (data, size) =>
  ArrayBuffer.isView(data) &&
  data.BYTES_PER_ELEMENT === 1 &&
  data.length === size;

// Inputs are paired, unscaled RGBA bytes with the top-left pixel at (x,y)
// in the supplied source sheet. Only score an unambiguously registered pose.
export function scarfMetrics({ x, y, w, h }, before, after) {
  if (
    ![x, y, w, h].every(Number.isSafeInteger) ||
    x < 0 ||
    y < 0 ||
    w <= 0 ||
    h <= 0 ||
    x + w > 1536 ||
    y + h > 1024
  )
    throw RangeError("Expected an in-bounds source crop");
  if (!validBuffer(before, w * h * 4) || !validBuffer(after, w * h * 4))
    throw RangeError("Expected paired RGBA images at the crop resolution");
  const within = ([u, v]) => u >= x && u < x + w && v >= y && v < y + h;
  const candidates = poses.filter((p) => within(p.samples[0]));
  if (candidates.length !== 1) return null;
  const { name, samples } = candidates[0];
  const points = samples.map(([u, v, rgb], i) => {
    const key = sampleNames[i];
    if (!within([u, v])) return { key, observed: false };
    const j = 4 * ((v - y) * w + u - x);
    const rgb0 = read(before, j),
      rgb1 = read(after, j);
    const source = rgb.match(/../g).map((byte) => parseInt(byte, 16));
    if (rgb0[3] < 240 || delta(source, rgb0) > 3)
      return {
        key,
        observed: false,
        originalAlpha: rgb0[3],
        resultAlpha: rgb1[3],
      };
    return {
      key,
      observed: true,
      ...(key === "scarf"
        ? { inputRGB: rgb0.slice(0, 3), resultRGB: rgb1.slice(0, 3) }
        : {}),
      visible: rgb1[3] >= 240,
      shift: delta(rgb0.slice(0, 3), rgb1),
      alphaShift: Math.abs(rgb0[3] - rgb1[3]),
    };
  });
  const [scarf, ...controls] = points;
  const valid = controls.filter((c) => c.observed);
  if (valid.length < 3 || !scarf.observed) return null;
  let alphaChanges = 0,
    visibleColorChanges = 0,
    transparent = 0;
  for (let i = 0; i < before.length; i += 4) {
    const a = before[i + 3],
      b = after[i + 3];
    if (a !== b) alphaChanges++;
    if (!a && !b) transparent++;
    if (
      a &&
      b &&
      [0, 1, 2].some((j) => Math.abs(before[i + j] - after[i + j]) > 3)
    )
      visibleColorChanges++;
  }
  return {
    name,
    points,
    scarfChanged: scarf.visible && scarf.shift > 18,
    controls: valid.length,
    stable: valid.filter((p) => p.visible && p.shift <= 3 && p.alphaShift === 0)
      .length,
    alphaChanges,
    visibleColorChanges,
    transparent,
  };
}

// Recover a crop origin when a program trims a pose before drawing. Use the
// four non-scarf samples only. Never infer a pose from its selected palette.
// Partial registration cannot prove that an unobserved point was preserved.
export function locatePose(w, h, pixels) {
  if (
    ![w, h].every(Number.isSafeInteger) ||
    w <= 0 ||
    h <= 0 ||
    !validBuffer(pixels, 4 * w * h)
  )
    throw RangeError("Invalid pose buffer");
  if (w > 180 || h > 120) return null;
  const hits = new Map();
  for (const pose of poses) {
    for (const [j, [u, v, value]] of pose.samples.slice(1).entries()) {
      const [r, g, b] = value.match(/../g).map((n) => parseInt(n, 16));
      for (let i = 0; i < pixels.length; i += 4) {
        if (
          pixels[i + 3] < 240 ||
          Math.abs(pixels[i] - r) > 3 ||
          Math.abs(pixels[i + 1] - g) > 3 ||
          Math.abs(pixels[i + 2] - b) > 3
        )
          continue;
        const x = u - ((i / 4) % w),
          y = v - Math.floor(i / 4 / w);
        if (x < 0 || y < 0 || x + w > 1536 || y + h > 1024) continue;
        const [sx, sy] = pose.samples[0];
        if (sx < x || sy < y || sx >= x + w || sy >= y + h) continue;
        const key = [pose.name, x, y].join("/");
        if (!hits.has(key))
          hits.set(key, { name: pose.name, x, y, w, h, controls: new Set() });
        hits.get(key).controls.add(j);
      }
    }
  }
  // Adjacent rows of a smooth gradient can match three controls even when
  // all four point to the correct row. Require a unique strongest match.
  const possible = [...hits.values()];
  const best = possible.some((p) => p.controls.size === 4) ? 4 : 3;
  const candidates = possible.filter((p) => p.controls.size === best);
  if (candidates.length !== 1) return null;
  const { name, x, y, controls } = candidates[0];
  return { name, x, y, w, h, anchors: controls.size };
}

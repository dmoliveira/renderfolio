// Read-only measurements for the 362-pixel panels in prompts 325–330.
// Arrays hold unpremultiplied RGBA bytes. Matching counts include alpha.
// Brightness and edit size refer only to displayed RGB channel values.
import assert from "node:assert/strict";

export const side = 362;
const stride = side * 4;
const full = (a) => assert.equal(a.length, stride * side, "Expected one panel");
const brightness = (a, i) =>
  a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722;
const delta = (a, b, i) =>
  Math.max(
    Math.abs(a[i] - b[i]),
    Math.abs(a[i + 1] - b[i + 1]),
    Math.abs(a[i + 2] - b[i + 2]),
  );
export function edits(a, b) {
  full(a);
  full(b);
  let changed = 0,
    border = 0;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      if (delta(a, b, y * stride + 4 * x) <= 18) continue;
      changed++;
      if (x < 15 || y < 15 || x >= side - 15 || y >= side - 15) border++;
    }
  return { changed, border };
}

export function rail(a, b) {
  full(a);
  full(b);
  let dark = 0,
    changed = 0,
    crossing = 0;
  for (let y = 230; y <= 266; y++)
    for (let x = 24; x <= 340; x++) {
      const i = y * stride + 4 * x;
      if (brightness(a, i) >= 45) continue;
      dark++;
      if (delta(a, b, i) > 18) changed++;
      if (delta(a, b, i - stride * 6) > 18 && delta(a, b, i + stride * 6) > 18)
        crossing++;
    }
  return { dark, changed, crossing };
}

export function rain(a, b) {
  full(a);
  full(b);
  const gradient = (image, i) => [
    brightness(image, i + 4) - brightness(image, i - 4),
    brightness(image, i + stride) - brightness(image, i - stride),
  ];
  let strong = 0,
    inPlace = 0,
    shifted = 0;
  // Compare at the source position and seven pixels right with equal margins.
  for (let y = 1; y < side - 1; y++)
    for (let x = 1; x < side - 8; x++) {
      const i = y * stride + 4 * x,
        u = gradient(a, i),
        strength = Math.hypot(...u);
      if (strength < 80) continue;
      strong++;
      function retained(index) {
        const v = gradient(b, index),
          length = Math.hypot(...v);
        return (
          length >= 0.33 * strength &&
          u[0] * v[0] + u[1] * v[1] >= Math.SQRT1_2 * length * strength
        );
      }
      if (retained(i)) inPlace++;
      if (retained(i + 28)) shifted++;
    }
  return { strong, inPlace, shifted };
}

function differingPixels(a, b) {
  full(a);
  full(b);
  let count = 0;
  for (let i = 0; i < a.length; i += 4)
    if (delta(a, b, i) || a[i + 3] !== b[i + 3]) count++;
  return count;
}

export function panorama(source, { left, right, result, preGuide }) {
  full(source);
  const w = Math.round(0.65 * side);
  for (const input of [left, right]) assert.equal(input.length, w * stride);
  let leftDiff = 0,
    rightDiff = 0;
  for (let y = 0; y < side; y++)
    for (let i = 0; i < w * 4; i++) {
      if (left[y * w * 4 + i] !== source[y * stride + i]) leftDiff++;
      if (right[y * w * 4 + i] !== source[y * stride + 4 * (side - w) + i])
        rightDiff++;
    }
  // Search the two strips independently of the formula for their expected overlap.
  const matches = [];
  widths: for (let overlap = 1; overlap < w; overlap++) {
    for (let y = 0; y < side; y++)
      for (let i = 0; i < overlap * 4; i++) {
        if (left[4 * (y * w + w - overlap) + i] !== right[4 * y * w + i])
          continue widths;
      }
    matches.push(overlap);
  }
  const displayDiff = differingPixels(source, result);
  const blendDiff = differingPixels(source, preGuide ?? result);
  return { leftDiff, rightDiff, matches, blendDiff, displayDiff };
}

function channel(v) {
  const t = v / 255,
    x = t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
  const encode = (n) =>
    Math.round(
      255 * (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055),
    );
  const dark = 0.4 * x,
    bright = Math.min(1, 2.4 * x);
  return [encode(dark), encode(bright), encode(0.55 * dark + 0.45 * bright)];
}
const lookup = Array.from({ length: 256 }, (_, i) => channel(i));
export function exposure(source, { original, result, dark, bright }) {
  for (const a of [source, original, result]) full(a);
  const previews = dark != null || bright != null;
  if (previews) {
    full(dark);
    full(bright);
  }
  const maxError = previews ? [0, 0] : [0];
  let absolute = 0,
    before255 = 0,
    after255 = 0;
  for (let i = 0; i < source.length; i++) {
    if (i % 4 === 3) continue;
    const v = source[i],
      r = result[i],
      c = lookup[v];
    if (previews) {
      maxError[0] = Math.max(maxError[0], Math.abs(c[0] - dark[i]));
      maxError[1] = Math.max(maxError[1], Math.abs(c[1] - bright[i]));
    } else maxError[0] = Math.max(maxError[0], Math.abs(c[2] - r));
    absolute += Math.abs(r - v);
    if (v === 255) before255++;
    if (r === 255) after255++;
  }
  return {
    sourceDiff: differingPixels(source, original),
    formula: previews ? "exposure pair" : "55:45 linear blend",
    maxError,
    before255,
    after255,
    meanChange: +(absolute / (side * side * 3)).toFixed(2),
  };
}

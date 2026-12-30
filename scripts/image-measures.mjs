// Read-only measurements for the 362-pixel panels in the image editing suite.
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

// The published Alpha buttons visualize the matte as opaque greyscale.
// In the outer half of each wheel look for light, thin, roughly radial marks.
// The darker neighbors are a local control for a matte that keeps the wall too.
export function bicycle(source, mask) {
  full(source);
  full(mask);
  let clear = 0,
    opaque = 0,
    wall = 0;
  for (let i = 0; i < mask.length; i += 4) {
    const v = mask[i];
    if (mask[i + 1] !== v || mask[i + 2] !== v || mask[i + 3] !== 255)
      throw Error("Expected a greyscale view of the alpha channel");
    if (v === 0) clear++;
    if (v === 255) opaque++;
    if (i < 70 * stride && v > 40) wall++;
  }
  const wheels = [
    [80, 235, -1],
    [289, 238, 1],
  ].map(([cx, cy, sign]) => {
    let rim = 0,
      highlights = 0,
      retained = 0,
      neighbors = 0,
      isolated = 0;
    const at = (x, y) => Math.round(y) * stride + 4 * Math.round(x);
    // One hit per 5-degree ray, even for a thick tire. Stay inside the panel.
    for (let j = 0; j < 72; j++) {
      const theta = (j * Math.PI) / 36;
      for (let r = 62; r <= 77; r++) {
        const x = Math.round(cx + r * Math.cos(theta)),
          y = Math.round(cy + r * Math.sin(theta));
        if (x >= 0 && x < side && y >= 0 && y < side && mask[at(x, y)] > 150) {
          rim++;
          break;
        }
      }
    }
    for (let dy = -55; dy <= 55; dy++)
      for (let u = 12; u <= 55; u++) {
        const dx = sign * u,
          radius = Math.hypot(dx, dy);
        if (radius < 24 || radius > 55) continue;
        const x = cx + dx,
          y = cy + dy;
        const p = at(x, y),
          q = at(x - (3 * dy) / radius, y + (3 * dx) / radius),
          r = at(x + (3 * dy) / radius, y - (3 * dx) / radius);
        const light = brightness(source, p);
        if (
          light < 100 ||
          light - Math.max(brightness(source, q), brightness(source, r)) < 32
        )
          continue;
        highlights++;
        const center = mask[p] > 40,
          a = mask[q] > 40,
          b = mask[r] > 40;
        if (center) retained++;
        if (a) neighbors++;
        if (b) neighbors++;
        if (center && !a && !b) isolated++;
      }
    return { rim, highlights, retained, neighbors, isolated };
  });
  return { clear, opaque, mixed: side * side - clear - opaque, wall, wheels };
}

// Compare two narrow strips inside the sofa feet and the neighboring floor.
// A front edge below the feet may never touch those neighboring samples.
export function rug(source, result) {
  full(source);
  full(result);
  let above = 0,
    under = 0,
    front = 0;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      if (delta(source, result, y * stride + 4 * x) <= 18) continue;
      if (y < 284) above++;
      else if (y < 310) under++;
      else front++;
    }
  const feet = [false, true].map((right) => {
    let changes = 0,
      leftNeighbor = 0,
      rightNeighbor = 0;
    for (let y = 290; y <= 306; y++) {
      const leftEdge = right ? (y < 298 ? 316 : 317) : 62;
      for (let x = leftEdge; x < leftEdge + 2; x++) {
        const i = y * stride + 4 * x;
        if (delta(source, result, i) > 18) changes++;
        if (delta(source, result, i - 32) > 18) leftNeighbor++;
        if (delta(source, result, i + 32) > 18) rightNeighbor++;
      }
    }
    return { changes, leftNeighbor, rightNeighbor };
  });
  function patch(row) {
    let before = 0,
      after = 0,
      count = 0;
    for (let y = row; y < row + 8; y++)
      for (let x = 120; x <= 250; x++) {
        const i = y * stride + x * 4;
        before += brightness(source, i);
        after += brightness(result, i);
        count++;
      }
    return [Math.round(before / count), Math.round(after / count)];
  }
  return { above, under, front, feet, shade: patch(295), light: patch(322) };
}

// Check fixed positions in the supplied panels, independent of the UI scale.
// Coordinates include both ends. Luma is in display levels, not linear light.
export function wall(source, result) {
  full(source);
  full(result);
  function patch(x0, y0, x1, y1) {
    let pixels = 0,
      changed = 0,
      blueGain = 0,
      drift = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * stride + x * 4;
        pixels++;
        if (delta(source, result, i) > 18) changed++;
        blueGain +=
          result[i + 2] - result[i + 1] - (source[i + 2] - source[i + 1]);
        drift += Math.abs(brightness(result, i) - brightness(source, i));
      }
    }
    return {
      pixels,
      changed,
      blueGain: blueGain / pixels,
      drift: drift / pixels,
    };
  }
  return {
    shade: patch(90, 20, 205, 82),
    sun: patch(62, 148, 111, 177),
    sofa: patch(137, 240, 300, 259),
    floor: patch(95, 320, 280, 345),
    lamp: patch(25, 89, 60, 110),
    pole: patch(42, 130, 44, 219),
  };
}

// Correlate high frequency wear and low frequency tone together. A flat
// patch has no pattern to compare, so its correlation is undefined.
function tilePatch(image, left, top) {
  const samples = new Float64Array(70 * 70);
  let sum = 0,
    blue = 0,
    n = 0;
  for (let y = top; y < top + 70; y++) {
    for (let x = left; x < left + 70; x++) {
      const i = y * stride + x * 4;
      if (image[i + 2] > image[i]) blue++;
      samples[n++] = brightness(image, i);
      sum += samples[n - 1];
    }
  }
  const mean = sum / n;
  let squares = 0;
  for (let i = 0; i < n; i++) {
    samples[i] -= mean;
    squares += samples[i] * samples[i];
  }
  return { blue, samples, norm: Math.sqrt(squares) };
}

export function tile(source, result) {
  full(source);
  full(result);
  const center = tilePatch(result, 279, 282);
  let outside = 0,
    grout = 0,
    groutSize = 0,
    closest = null;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const changed = delta(source, result, y * stride + x * 4) > 18;
      if ((x < 260 || y < 265) && changed) outside++;
      if (
        (x >= 266 && x <= 272 && y >= 269) ||
        (y >= 269 && y <= 275 && x >= 266)
      ) {
        groutSize++;
        if (changed) grout++;
      }
    }
  }
  const blueCenters = [];
  for (const [left, top] of [
    [8, 10],
    [188, 10],
    [98, 101],
    [279, 101],
    [8, 192],
    [188, 192],
    [98, 282],
  ]) {
    blueCenters.push(tilePatch(source, left, top).blue);
    if (center.norm < 1e-6) continue;
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const ref = tilePatch(source, left + dx, top + dy);
        if (ref.norm < 1e-6) continue;
        let product = 0;
        for (let i = 0; i < center.samples.length; i++)
          product += ref.samples[i] * center.samples[i];
        const correlation = Math.max(
          -1,
          Math.min(1, product / (center.norm * ref.norm)),
        );
        if (!closest || correlation > closest.correlation)
          closest = { x: left + dx, y: top + dy, correlation };
      }
  }
  return { blue: center.blue, blueCenters, outside, grout, groutSize, closest };
}

export function train(source, low, high) {
  full(source);
  full(low);
  full(high);
  function windowBand(image) {
    let gradient = 0,
      overshoot = 0,
      samples = 0;
    for (let y = 146; y <= 190; y++) {
      for (let x = 20; x <= 339; x++) {
        const i = y * stride + x * 4;
        const level = brightness(image, i);
        let min = 255,
          max = 0;
        for (let dx = -6; dx <= 6; dx++) {
          const v = brightness(source, i + dx * 4);
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
        if (level < min - 12 || level > max + 12) overshoot++;
        if (x > 20) gradient += Math.abs(level - brightness(image, i - 4));
        samples++;
      }
    }
    return { gradient: gradient / (samples - 45), overshoot, samples };
  }
  const original = windowBand(source);
  function compare(image) {
    const values = windowBand(image);
    return {
      ...values,
      ratio:
        original.gradient > 1e-9 ? values.gradient / original.gradient : null,
    };
  }
  let responsive = 0;
  for (let i = 0; i < low.length; i += 4)
    if (delta(low, high, i) > 0) responsive++;
  return { original, low: compare(low), high: compare(high), responsive };
}

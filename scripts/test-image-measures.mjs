import { test } from "node:test";
import assert from "node:assert/strict";
import {
  side,
  edits,
  exposure,
  panorama,
  rail,
  rain,
} from "./image-measures.mjs";

const area = side * side;
const panel = () => new Uint8Array(area * 4);
const index = (x, y) => 4 * (y * side + x);

test("Count changed pixels once and keep the 15-pixel border distinct", () => {
  const a = panel(),
    b = panel();
  b.fill(18, index(0, 15), index(0, 15) + 3);
  b.fill(19, index(15, 15), index(15, 15) + 3);
  b[index(347, 19)] = 21;
  b[index(34, 55) + 3] = 255;
  assert.deepEqual(edits(a, b), { changed: 2, border: 1 });
  assert.throws(() => edits(a, b.slice(4)));
});
test("A dark rail sample is distinct from changed print above and below", () => {
  const a = panel().fill(130),
    b = a.slice();
  const k = index(91, 240);
  a.fill(10, k, k + 3);
  b.set(a);
  b[index(91, 234)] = 50;
  b[index(91, 246)] = 50;
  assert.deepEqual(rail(a, b), { dark: 1, changed: 0, crossing: 1 });
  b[k] += 19;
  assert.deepEqual(rail(a, b), { dark: 1, changed: 1, crossing: 1 });
});
test("Distinguish stationary, displaced and inverted edges", () => {
  const stripe = (x) => {
    const a = panel();
    for (let y = 0; y < side; y++) a.fill(255, index(x, y), index(362, y));
    return a;
  };
  const a = stripe(100);
  const n = (side - 2) * 2;
  assert.deepEqual(rain(a, a), { strong: n, inPlace: n, shifted: 0 });
  assert.deepEqual(rain(a, stripe(107)), { strong: n, inPlace: 0, shifted: n });
  assert.equal(
    rain(
      a,
      a.map((v) => 255 - v),
    ).inPlace,
    0,
  );
});
test("Find a unique intersection and separate annotations from the blend", () => {
  const a = panel(),
    left = new Uint8Array(235 * side * 4),
    right = left.slice();
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const i = index(x, y);
      a[i] = x & 255;
      a[i + 1] = x >> 8;
      a[i + 2] = y & 255;
      a[i + 3] = 255;
    }
    left.set(a.slice(index(0, y), index(235, y)), 4 * 235 * y);
    right.set(a.slice(index(127, y), index(side, y)), 4 * 235 * y);
  }
  const result = a.slice();
  result[index(181, 3)] = 255;
  const args = { left, right, result, preGuide: a };
  assert.deepEqual(panorama(a, args), {
    leftDiff: 0,
    rightDiff: 0,
    matches: [108],
    displayDiff: 1,
    blendDiff: 0,
  });
  right[3] = 0;
  assert.deepEqual(panorama(a, args).matches, []);
  assert.equal(panorama(a, args).rightDiff, 1);
  assert.throws(() => panorama(a, { ...args, left: right.slice(4) }));
});
test("A repeating panel does not imply unique alignment", () => {
  const a = panel(),
    b = new Uint8Array(side * 235 * 4);
  const stats = panorama(a, { left: b, right: b, result: a });
  assert.equal(stats.matches.length, 234);
});
test("Use clipped linear light for the two exposures, leaving alpha out", () => {
  const original = panel(),
    result = panel(),
    dark = panel(),
    bright = panel();
  original.set([0, 128, 255, 255]);
  dark.set([0, 83, 170, 255]);
  bright.set([0, 191, 255, 255]);
  result.set([0, 144, 214, 255]);
  const pair = exposure(original, { original, result, dark, bright });
  assert.deepEqual(pair.maxError, [0, 0]);
  assert.equal(pair.before255, 1);
  assert.equal(pair.after255, 0);
  const fused = exposure(original, { original, result });
  assert.deepEqual(fused.maxError, [0]);
  assert.throws(() => exposure(original, { original, result, dark }));
  dark[1] = 51;
  assert.equal(
    exposure(original, { original, result, dark, bright }).maxError[0],
    32,
  );
});

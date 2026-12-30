import { test } from "node:test";
import assert from "node:assert/strict";
import {
  side,
  edits,
  exposure,
  panorama,
  rail,
  rain,
  bicycle,
  rug,
  wall,
  tile,
  train,
} from "./image-measures.mjs";

import { shifts, points, measure } from "./panel-motion.mjs";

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

test("Separate a thin light spoke from a wheel full of background", () => {
  const black = panel();
  for (let i = 3; i < black.length; i += 4) black[i] = 255;
  const source = black.slice();
  for (const [x, y] of [
    [42, 235],
    [327, 238],
    [80, 271],
    [260, 238],
  ])
    source.fill(155, index(x, y), index(x, y) + 3);
  const correct = source.slice();
  const m = bicycle(source, correct);
  assert.equal(m.mixed, 4);
  for (const w of m.wheels)
    assert.deepEqual(w, {
      rim: 0,
      highlights: 1,
      retained: 1,
      neighbors: 0,
      isolated: 1,
    });
  const full = bicycle(
    source,
    black.map(() => 255),
  );
  assert.equal(full.wall, 70 * 362);
  assert.equal(full.clear, 0);
  for (const w of full.wheels)
    assert.deepEqual(w, {
      rim: 72,
      highlights: 1,
      retained: 1,
      neighbors: 2,
      isolated: 0,
    });
  assert.equal(bicycle(source, black).wheels[0].retained, 0);
  assert.throws(() => bicycle(source, panel()), /greyscale/);
  correct[0] = 88;
  assert.throws(() => bicycle(source, correct), /greyscale/);
});
test("Count each wheel ray once and ignore pixels across the canvas edge", () => {
  const mask = panel();
  for (let y = 0; y < 362; y++)
    for (let x = 0; x < 362; x++) {
      const i = index(x, y);
      mask[i + 3] = 255;
      if (Math.abs(66 - Math.hypot(x - 80, y - 235)) <= 1.5 || x <= 5)
        mask.fill(255, i, i + 3);
    }
  const [left, right] = bicycle(mask, mask).wheels;
  assert.equal(left.rim, 72);
  assert.equal(right.rim, 0);
});

test("Distinguish moving layers from a global shift and a still image", () => {
  let seed = 916;
  const original = Uint8Array.from({ length: side * side }, () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 24;
  });
  const layers = original.slice(),
    whole = original.slice();
  for (let y = 0; y < side; y++)
    for (let x = 4; x < side; x++) {
      layers[y * side + x] = original[y * side + x - (x > 140 ? 4 : 1)];
      whole[y * side + x] = original[y * side + x - 4];
    }
  const matches = shifts([original, original, whole, layers], points);
  const movement = measure(matches);
  assert.equal(movement.depth, 1);
  assert.equal(movement.moving, 2);
  assert.deepEqual(
    movement.frames.map((f) => f.offset),
    [0, 0, 3],
  );
  assert.equal(matches.village[2].x, 1);
  assert.equal(matches.window[2].x, 4);
});
test("Ambiguous or incomplete images cannot confirm relative movement", () => {
  const uniform = new Uint8Array(side * side);
  assert.equal(measure(shifts([uniform, uniform], points)).moving, 0);
  const repeated = Uint8Array.from({ length: side * side }, (_, i) =>
    i % 2 ? 240 : 0,
  );
  const inverted = repeated.map((x) => 240 - x);
  assert.equal(measure(shifts([repeated, inverted], points)).depth, 0);
  assert.throws(() => shifts([uniform, uniform.slice(1)], points), /362/);
  assert.throws(() => shifts([uniform], points));
});

test("Measure both tilted sofa feet separately from the floor and the seat", () => {
  const src = panel(),
    result = src.slice();
  result[index(60, 283)] = 19;
  result[index(62, 284)] = 100;
  result[index(62, 290)] = 20;
  result[index(316, 297)] = 225;
  result[index(316, 298)] = 225;
  result[index(318, 306)] = 35;
  result[index(317 - 8, 305)] = 22;
  result[index(63 + 8, 299)] = 26;
  result[index(187, 309)] = 18;
  result[index(187, 310)] = 19;
  for (let y = 322; y < 330; y++) result.fill(75, index(120, y), index(251, y));
  const m = rug(src, result);
  assert.deepEqual([m.above, m.under, m.front], [1, 7, 1049]);
  assert.deepEqual(m.feet, [
    { changes: 1, leftNeighbor: 0, rightNeighbor: 1 },
    { changes: 2, leftNeighbor: 1, rightNeighbor: 0 },
  ]);
  assert.deepEqual(m.shade, [0, 0]);
  assert.deepEqual(m.light, [0, 75]);
  assert.throws(() => rug(src, result.slice(4)));
});

test("Wall patches separate relative blue from brightness and keep the lamp pole distinct", () => {
  const a = panel(),
    b = panel();
  for (let y = 148; y <= 177; y++)
    for (let x = 62; x <= 111; x++) {
      b[index(x, y) + 1] = 5;
      b[index(x, y) + 2] = 23;
    }
  b[index(42, 219)] = 19;
  b[index(43, 218)] = 18;
  b[index(41, 213)] = 20;
  const r = wall(a, b);
  assert.equal(r.sun.pixels, 1500);
  assert.equal(r.sun.blueGain, 18);
  assert(Math.abs(r.sun.drift - (5 * 0.7152 + 23 * 0.0722)) < 1e-9);
  assert.equal(r.shade.changed, 0);
  assert.equal(r.pole.changed, 1);
  assert.equal(r.sofa.changed + r.lamp.changed + r.floor.changed, 0);
  assert.throws(() => wall(a, b.slice(4)), /panel/);
});

test("A blue repair can still repeat a shifted copy of the source wear", () => {
  const a = panel();
  let n = 675;
  for (let y = 0; y < 70; y++)
    for (let x = 0; x < 70; x++) {
      n = (n * 16807) % 2147483647;
      a[index(190 + x, 191 + y) + 2] = 1 + (n % 160);
    }
  const b = a.slice();
  for (let y = 0; y < 70; y++)
    for (let x = 0; x < 70; x++)
      b[index(279 + x, 282 + y) + 2] = a[index(190 + x, 191 + y) + 2] + 25;
  b[index(266, 269)] = 19;
  b[index(259, 270)] = 21;
  b[index(285, 264)] = 19;
  const r = tile(a, b);
  assert.equal(r.blue, 4900);
  assert.equal(r.grout, 1);
  assert.equal(r.outside, 2);
  assert.equal(r.groutSize, 7 * (93 + 96 - 7));
  assert.equal(r.blueCenters.length, 7);
  assert.deepEqual([r.closest.x, r.closest.y], [190, 191]);
  assert(r.closest.correlation > 0.999999);
  assert.equal(tile(b, panel()).closest, null);
});

test("Window contrast, local overshoot and slider response describe different effects", () => {
  const a = panel();
  for (let y = 146; y <= 190; y++)
    for (let x = 20; x <= 339; x++) {
      const i = index(x, y);
      a.fill(x % 2 ? 100 : 90, i, i + 3);
    }
  const b = a.slice();
  for (let y = 146; y <= 190; y++)
    for (let x = 20; x <= 339; x += 2) {
      const i = index(x, y);
      b.fill(80, i, i + 3);
    }
  b[index(2, 2)] = 1;
  const r = train(a, a, b);
  assert.equal(r.high.samples, 14400);
  assert.equal(r.low.ratio, 1);
  assert(Math.abs(r.high.ratio - 2) < 1e-9);
  assert.equal(r.high.overshoot, 0);
  assert.equal(r.responsive, 7201);
  b.fill(113, index(100, 180), index(100, 180) + 3);
  assert.equal(train(a, a, b).high.overshoot, 1);
  const flat = train(panel(), panel(), panel());
  assert.equal(flat.low.ratio, null);
  assert.equal(flat.responsive, 0);
});

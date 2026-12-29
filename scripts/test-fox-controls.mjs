import test from "node:test";
import assert from "node:assert/strict";
import { pixelChanges } from "./fox-controls.mjs";

test("an unchanged walk frame has no changed pixels", () => {
  for (const a of [[], [1, 2, 3, 4]])
    assert.deepEqual(pixelChanges(a, a), {
      pixels: a.length / 4,
      changed: 0,
      above18: 0,
      alpha: 0,
      max: 0,
    });
});
test("measure per-pixel changes, with a strict per-channel threshold", () => {
  const a = Buffer.alloc(16);
  const b = Buffer.from([1, 2, 3, 4, 18, 0, 0, 0, 0, 0, 19, 0, 0, 0, 0, 0]);
  for (const [x, y] of [
    [a, b],
    [b, a],
  ])
    assert.deepEqual(pixelChanges(x, y), {
      pixels: 4,
      changed: 3,
      above18: 1,
      alpha: 1,
      max: 19,
    });
});
test("reject incompatible and truncated frames", () => {
  assert.throws(() => pixelChanges([], [0, 0, 0, 0]), RangeError);
  assert.throws(() => pixelChanges([0, 0, 0], [1, 1, 1]), RangeError);
});

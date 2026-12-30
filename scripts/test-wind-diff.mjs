import test from "node:test";
import assert from "node:assert/strict";
import { windDiff } from "./wind-diff.mjs";
const image = (data) => ({ width: 2, height: 1, data: Uint8Array.from(data) });
test("Count pixels with an RGBA channel changing by more than four", () => {
  const a = image([0, 0, 0, 255, 100, 100, 100, 255]);
  assert.deepEqual(windDiff(a, image([4, 0, 0, 255, 100, 100, 100, 250])), {
    changedPixels: 1,
    maxChannelDifference: 5,
    width: 2,
    height: 1,
  });
  assert.equal(windDiff(a, a).changedPixels, 0);
});
test("Reject mismatched canvas sizes and malformed pixel buffers", () => {
  const a = image([0, 0, 0, 255, 100, 100, 100, 255]);
  assert.throws(() => windDiff(a, { ...a, width: 1 }), /dimensions/);
  assert.throws(() => windDiff(a, { ...a, data: new Uint8Array(4) }), /RGBA/);
});

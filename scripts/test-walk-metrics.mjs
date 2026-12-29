import { test } from "node:test";
import assert from "node:assert/strict";
import { bottomEdge, verticalSpan, compareWalk } from "./walk-metrics.mjs";
function mask(frame) {
  const pixels = Buffer.alloc(4 * 3 * 4);
  pixels[0] = frame;
  for (const [row, alpha] of [
    [0, 255],
    [1, 128],
    [2, 1],
  ]) {
    for (const x of [0, 2]) pixels[4 * (row * 4 + x) + 3] = alpha;
  }
  pixels[4 * 11 + 3] = 255;
  return pixels;
}
test("The edge is the first boundary after a row with two qualifying pixels", () => {
  const p = mask(0);
  assert.equal(bottomEdge(p, 4, 3, 192), 1);
  assert.equal(bottomEdge(p, 4, 3, 128), 2);
  assert.equal(bottomEdge(p, 4, 3, 1), 3);
  assert.equal(bottomEdge(Buffer.alloc(p.length), 4, 3, 128), null);
  assert.throws(() => bottomEdge(p, 4, 4, 128), RangeError);
});
test("Compare positions only in a shared unit", () => {
  assert.deepEqual(
    verticalSpan([
      { y: 12, scale: 4 },
      { y: 6, scale: 4 },
    ]),
    { canvas: 6, source: 1.5 },
  );
  assert.deepEqual(
    verticalSpan([
      { y: 12, scale: 4 },
      { y: 6, scale: 3 },
    ]),
    { canvas: 6, source: null },
  );
  assert.equal(verticalSpan([{ y: null, scale: 1 }]), null);
  assert.equal(verticalSpan([{ y: 0, scale: 0 }]), null);
});
const series = () =>
  Array.from({ length: 7 }, (_, i) => {
    const sprite = { w: 4, h: 3, scale: 2, rgba: mask(i).toString("base64") };
    return {
      original: { ...sprite, top: 20 - i },
      aligned: { ...sprite, top: 20 },
    };
  });
test("The same masks can be displayed at different heights", () => {
  const walk = compareWalk(series());
  assert.equal(walk.distinct, 7);
  assert.equal(walk.spans[128].original.source, 3);
  assert.equal(walk.spans[192].aligned.source, 0);
});
test("Incomplete, mismatched and repeated walk frames are inconclusive", () => {
  const data = series();
  assert.throws(() => compareWalk(data.slice(1)), /seven pairs/);
  data[2].original = data[1].original;
  assert.throws(() => compareWalk(data), /identical masks/);
  data[2].aligned = data[1].aligned;
  assert.throws(() => compareWalk(data), /distinct/);
});

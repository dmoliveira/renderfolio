import { test } from "node:test";
import assert from "node:assert/strict";
import { transparency } from "./arc-metrics.mjs";
const rgba = Buffer.from(
  [0, 31, 32, 128, 255, 127, 255, 0, 255].flatMap((a) => [42, 80, 90, a]),
).toString("base64");
test("Count corners once and keep the center out of the border measurement", () => {
  assert.deepEqual(transparency({ w: 3, h: 3, rgba, copies: 2 }), {
    w: 3,
    h: 3,
    copies: 2,
    clear: 2,
    partial: 4,
    opaque: 3,
    edge: 8,
    edge32: 5,
    edge128: 3,
  });
});
test("Require a complete mask", () => {
  assert.throws(
    () => transparency({ w: 4, h: 3, rgba, copies: 1 }),
    RangeError,
  );
});
import { measureCommon } from "./arc-metrics.mjs";
test("Compare the same reference pixels after translating each mask", () => {
  const sheet = {
    width: 4,
    height: 1,
    data: Buffer.from([
      0, 0, 0, 0, 50, 24, 13, 255, 98, 181, 191, 255, 0, 0, 0, 0,
    ]),
  };
  const frame = {
    x: 1,
    y: 0,
    w: 2,
    h: 1,
    data: Buffer.from([1, 2, 3, 32, 1, 2, 3, 192]),
  };
  const region = [{ x: 1, y: 0, w: 2, h: 1 }];
  assert.deepEqual(measureCommon(sheet, [frame], region), {
    dark: { n: 1, clear: 0, alpha32: 1 },
    bright: { n: 1, alpha192: 1, opaque: 0 },
  });
  assert.equal(measureCommon(sheet, [], region), null);
  assert.equal(measureCommon(sheet, [frame, frame], region), null);
});

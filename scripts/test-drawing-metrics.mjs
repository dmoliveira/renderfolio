import assert from "node:assert/strict";
import { test } from "node:test";
import { difference, vectorChecks, physicsChecks } from "./drawing-metrics.mjs";

const sample = (
  layers,
  left = 100,
  overlap = 100,
  right = 100,
  corner = 100,
) => {
  const gray = (n) => [n, n, n];
  return {
    layers,
    samples: {
      left: gray(left),
      overlap: gray(overlap),
      right: gray(right),
      corner: gray(corner),
    },
  };
};
const scene = {
  empty: sample(3, 0, 0, 0, 0),
  two: sample(5),
  cut: sample(4, 100, 0, 0),
  undo: sample(5),
  union: sample(4),
  before: sample(4),
  point: sample(4, 100, 100, 100, 0),
  restored: sample(4),
};
const passes = (s) =>
  Object.values(vectorChecks(s)).filter((x) => x === "passed").length;
test("Allow preexisting layers and either subtraction order", () => {
  assert.equal(passes(scene), 6);
  assert.equal(passes({ ...scene, cut: sample(4, 0, 0, 100) }), 6);
});
test("A no-op, erasure or XOR is not a subtraction", () => {
  for (const cut of [
    scene.two,
    scene.empty,
    sample(4, 100, 0, 100),
    sample(4),
    null,
  ]) {
    assert.equal(passes({ ...scene, cut }), 4);
  }
});
test("Layer count, interior stability and a matching undo are required", () => {
  assert.equal(passes({ ...scene, union: scene.two }), 3);
  assert.equal(passes({ ...scene, point: sample(4, 0, 100, 100, 0) }), 4);
  assert.equal(passes({ ...scene, undo: sample(5, 140) }), 5);
  assert.equal(passes({ ...scene, restored: undefined }), 5);
  assert.equal(
    passes({ ...scene, empty: { ...scene.empty, layers: null } }),
    0,
  );
  assert.equal(passes({}), 0);
});
test("A missing or malformed sample is inconclusive", () => {
  for (const value of [null, [], [0, 0], [NaN, 0, 0], [256, 0, 0]]) {
    const s = structuredClone(scene);
    s.two.samples.left = value;
    assert.equal(passes(s), 0);
  }
});
const pix = (v) => new Uint8Array([v, v, v, 255]);
const physics = {
  empty: pix(5),
  shapes: pix(9),
  rest: pix(10),
  editingPause: pix(80),
  beforeEdit: pix(80),
  edited: pix(65),
  resetEdited: pix(10),
  settled: pix(10),
  run: pix(60),
  paused: pix(80),
  still: pix(80),
  reset: pix(10),
};
test("Only RGB contributes to the physics difference", () => {
  assert.equal(difference(pix(10), [6, 8, 10, 0]), 2);
  assert.ok(Number.isNaN(difference([], [])));
  assert.ok(Number.isNaN(difference(pix(10), [0, 0])));
});
test("Stationary, drifting and already reset scenes cannot prove pause and reset", () => {
  const count = (s) =>
    Object.values(physicsChecks(s).checks).filter((x) => x === "passed").length;
  assert.equal(count(physics), 7);
  assert.equal(count({ ...physics, run: physics.rest }), 2);
  assert.equal(count({ ...physics, still: pix(79) }), 3);
  assert.equal(count({ ...physics, paused: pix(10), still: pix(10) }), 3);
  assert.equal(count({ ...physics, reset: pix(11) }), 5);
  assert.equal(count({ ...physics, edited: pix(80) }), 5);
  assert.equal(count({ ...physics, resetEdited: pix(75) }), 6);
  assert.equal(count({ ...physics, shapes: physics.rest }), 6);
  assert.equal(count({}), 0);
});

test("Only a stable reset mismatch after a confirmed edit fails", () => {
  const result = (extra) =>
    physicsChecks({ ...physics, ...extra }).checks[
      "Reset after a paused edit returns to the initial view"
    ];
  const wrong = { resetEdited: pix(65), settled: pix(65) };
  assert.equal(result(wrong), "failed");
  assert.equal(result({ ...wrong, settled: pix(10) }), "inconclusive");
  assert.equal(result({ ...wrong, settled: null }), "inconclusive");
  assert.equal(result({ ...wrong, editingPause: pix(65) }), "inconclusive");
  assert.equal(result({ ...wrong, reset: pix(65) }), "inconclusive");
  assert.equal(result({}), "passed");
});

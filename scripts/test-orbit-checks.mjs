import assert from "node:assert/strict";
import { test } from "node:test";
import { orbitStep, orbitResult } from "./orbit-checks.mjs";

function pose(angle = 0, r = 12) {
  return {
    position: [r * Math.sin(angle), 1, r * Math.cos(angle)],
    rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
  };
}
const series = () => ({
  opening: pose(),
  still: pose(),
  out: pose(0.2, 14),
  back: pose(0.25, 11),
  settled: pose(0.3, 11),
  right: pose(-0.2, 11),
  left: pose(0.55, 11),
});

test("A camera can orbit through north without zooming", () => {
  const step = orbitStep(pose(3), pose(-3));
  assert(Math.abs(step.depth) < 1e-12);
  assert(Math.abs(step.heading - (2 * Math.PI - 6)) < 1e-12);
  const result = orbitResult({ ...series(), out: pose(0.4), back: pose(0.5) });
  assert.equal(result.zoom.status, "inconclusive");
  assert.equal(result.drag.status, "passed");
});

test("Both opposite radial and yaw gestures exceed idle drift", () => {
  const result = orbitResult(series());
  assert.equal(result.zoom.status, "passed");
  assert(result.zoom.first > 1.9 && result.zoom.second < -2.9);
  assert.equal(result.drag.status, "passed");
  assert(Math.abs(result.drag.first + 0.5) < 1e-10);
  assert(Math.abs(result.drag.second - 0.75) < 1e-10);
});

test("Reject one-way, absent, noisy and near-vertical observations", () => {
  assert.equal(
    orbitResult({ ...series(), left: pose(-0.3) }).drag.status,
    "inconclusive",
  );
  assert.equal(
    orbitResult({ ...series(), opening: pose(0.25, 13) }).zoom.status,
    "inconclusive",
  );
  assert.equal(
    orbitResult({ ...series(), opening: pose(0.25) }).drag.status,
    "inconclusive",
  );
  assert.equal(orbitResult({}).drag.status, "inconclusive");
  assert.equal(orbitStep(pose(), pose(Math.PI)).depth, null);
  const vertical = { ...pose(), rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] };
  assert.equal(orbitStep(pose(), vertical).heading, null);
  assert.equal(orbitStep(pose(), { ...pose(), rotation: [1, 1, 1, 1] }), null);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, difference } from "./camera-pose.mjs";
const pose = (x, a = 0) => ({
  position: [x, 3, 5],
  rotation: [0, Math.sin(a / 2), 0, Math.cos(a / 2)],
});
const example = {
  opening: pose(0),
  still: pose(0),
  moved: pose(5),
  home: pose(0),
};

test("Translation and in-place turning can both demonstrate navigation", () => {
  for (const moved of [pose(5), pose(0, 0.5)]) {
    const result = assess({ ...example, moved });
    assert.equal(result.movement, "passed");
    assert.equal(result.home, "passed");
  }
});
test("Home requires both position and orientation, including equivalent quaternion signs", () => {
  const home = pose(0, 2 * Math.PI);
  assert.equal(assess({ ...example, home }).home, "passed");
  for (const wrong of [pose(0, 0.9), pose(4)])
    assert.equal(assess({ ...example, home: wrong }).home, "inconclusive");
});
test("Static or drifting cameras do not prove that controls work", () => {
  for (const input of [
    { moved: pose(0) },
    { still: pose(1) },
    { still: pose(0, 0.5) },
    { still: pose(0.08), moved: pose(0.2) },
  ]) {
    const r = assess({ ...example, ...input });
    assert.equal(r.movement, "inconclusive");
    assert.equal(r.home, "inconclusive");
  }
});
test("Absent or corrupt samples never pass", () => {
  for (const sample of [
    null,
    {},
    pose(NaN),
    { ...pose(1), rotation: [0, 0, 0, 0] },
  ]) {
    assert.equal(difference(sample, pose(1)), null);
    assert.equal(
      assess({ ...example, moved: sample }).movement,
      "inconclusive",
    );
    assert.equal(assess({ ...example, home: sample }).home, "inconclusive");
  }
});
test("A small movement still needs a substantial return", () => {
  for (const input of [
    { moved: pose(0.11), home: pose(0.09) },
    { moved: pose(0, 0.055), home: pose(0, 0.046) },
  ]) {
    const result = assess({ ...example, ...input });
    assert.equal(result.movement, "passed");
    assert.equal(result.home, "inconclusive");
  }
});

test("Rounding unit quaternions does not create artificial rotation", () => {
  const rounded = { ...pose(1), rotation: [0, 0.707, 0, 0.707] };
  assert.ok(difference(rounded, rounded).radians < 1e-6);
});

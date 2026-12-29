import assert from "node:assert/strict";
import test from "node:test";
import { gearPlan, summarizeRide } from "./gear-route.mjs";

const home = [-5, 0, 4];
const trip = (xs, ms = 16) =>
  xs.map((x, i) => ({ time: i * ms, position: [x, 0, 4], scale: [1, 1, 1] }));
const smooth = () => trip([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]);

test("The mechanic reaches the workshop, keeps the same scale and returns", () => {
  const summary = summarizeRide(smooth(), true, home);
  assert.deepEqual(summary.checks, {
    arrival: "passed",
    scale: "passed",
    crossing: "passed",
    home: "passed",
  });
  assert.equal(summary.middle, 3);
  assert.equal(summary.largest, 1);
  assert.equal(summary.durationMs, 16);
});

test("Arriving after a jump is different from seeing the whole ride", () => {
  const summary = summarizeRide(trip([-5, -4, 5, 5], 64), true, home);
  assert.equal(summary.checks.arrival, "passed");
  assert.equal(summary.checks.crossing, "failed");
  assert.equal(summary.largest, 9);
  assert.equal(summary.durationMs, 64);
  const rushed = summarizeRide(
    trip([-5, -4, -3, -1, 0, 1, 2, 3, 4, 5]),
    true,
    home,
  );
  assert.equal(rushed.checks.crossing, "failed");
});

test("Dropped frames, missing poses and unknown coordinates are inconclusive", () => {
  for (const trace of [
    [],
    null,
    trip([-4, 4]),
    [null, null, null],
    trip([-5, 0, 4], 0),
    trip([1, 2, 3, 4, 5]),
    trip([-5, -4, 4, 5], 300),
  ])
    assert.equal(
      summarizeRide(trace, true, home).checks.crossing,
      "inconclusive",
    );
  assert.equal(
    summarizeRide(smooth(), null, home).checks.arrival,
    "inconclusive",
  );
  assert.equal(summarizeRide(smooth(), true, null).checks.home, "inconclusive");
});

test("Detect a mid-ride scale change even if the last pose looks right", () => {
  const samples = smooth();
  samples[4].scale = [1, 1, 0.1];
  const { checks } = summarizeRide(samples, true, [0, 0, 0]);
  assert.equal(checks.scale, "failed");
  assert.equal(checks.home, "failed");
  assert.equal(checks.crossing, "passed");
});

test("Only the archived clockwork players use these controls", () => {
  assert.equal(gearPlan("294/sol/01").route, "queue");
  assert.equal(gearPlan("294/luna/01").route, "dock");
  for (const id of ["294/sol/02", "293/terra/01", "__proto__"])
    assert.equal(gearPlan(id), null);
});

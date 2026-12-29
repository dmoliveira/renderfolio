import test from "node:test";
import assert from "node:assert/strict";
import { assessRiver, riverPlan } from "./river-route.mjs";

function example(model) {
  const plan = riverPlan("296/" + model + "/01");
  const stop = (progress, label, frames = 0) => ({
    progress,
    label,
    z: (model === "sol" || model === "astra" ? -1 : 1) * plan.length * progress,
    frames,
  });
  const trip = {
    start: stop(plan.start, "Mountain spring"),
    rapid: stop(0.29, "Whitewater rapids"),
    field: stop(0.55, "Farmland"),
    paused: stop(0.555, "Farmland", 650),
    still: stop(0.555, "Farmland", 670),
    reversed: stop(0.528, "Farmland"),
    delta: stop(0.81, model === "terra" ? "The estuary" : "River delta"),
    sea: stop(1, "Open estuary"),
    home: stop(plan.start, "Mountain spring"),
    trace: {
      travel: 1.23 * plan.length,
      maxAngle: 3,
      maxStep: 1.5,
      scenes: 1,
      invalid: 0,
      frames: 1427,
    },
  };
  return [plan, trip];
}

test("Select only archived first runs of Source to Sea", () => {
  for (const id of ["296/sol/02", "295/sol/01", "296/generic/01", "296"])
    assert.equal(riverPlan(id), null);
  for (const name of ["luna", "terra", "sol", "astra"]) {
    const [plan, trip] = example(name);
    assert.equal(plan.model, name);
    assert.deepEqual(assessRiver(plan, trip), {
      downstream: true,
      pause: true,
      reverse: true,
      continuity: true,
      returned: true,
    });
  }
});

test("Check the landmarks, the paused display and the camera during reverse", () => {
  const [plan, t] = example("terra");
  t.rapid.label = "Clouds";
  assert.equal(assessRiver(plan, t).downstream, false);
  t.rapid.label = "The rapids";
  t.still.frames = t.paused.frames;
  assert.equal(assessRiver(plan, t).pause, false);
  t.still.frames += 20;
  t.still.progress += 0.005;
  assert.equal(assessRiver(plan, t).pause, false);
  t.reversed.z = t.still.z;
  assert.equal(assessRiver(plan, t).reverse, false);
  t.home.z = 100;
  assert.equal(assessRiver(plan, t).returned, false);
});

test("A scene replacement, a sudden turn or a short trace is inconclusive", () => {
  for (const change of [
    { frames: 10 },
    { scenes: 2 },
    { maxStep: 18 },
    { maxAngle: 21 },
    { invalid: 1 },
    { travel: 20 },
    { travel: Infinity },
  ]) {
    const [plan, t] = example("astra");
    Object.assign(t.trace, change);
    assert.equal(assessRiver(plan, t).continuity, false);
  }
});

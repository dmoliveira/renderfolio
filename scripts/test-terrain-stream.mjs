import test from "node:test";
import assert from "node:assert/strict";
import { terrainPlan, terrainChecks } from "./terrain-stream.mjs";

test("Select only the four first terrain runs", () => {
  for (const wrong of ["291", "291/astra/02", "291/test/01", "290/sol/01"])
    assert.equal(terrainPlan(wrong), null);
  for (const model of ["luna", "terra", "sol", "astra"])
    assert.equal(terrainPlan("291/" + model + "/01").model, model);
});
function samples() {
  const base = {
    count: 49,
    distance: 0,
    evicted: 0,
    added: 0,
    disposed: 0,
    unreleased: 0,
    rebuilt: 0,
    mismatched: 0,
    duplicates: 0,
    broken: 0,
    shared: 1764,
    maxSeam: 0,
  };
  return [
    { ...base },
    { ...base, distance: 212, evicted: 14, added: 14, disposed: 14 },
    { ...base, rebuilt: 14, disposed: 14 },
    { ...base, distance: 372, evicted: 28, added: 28, disposed: 28 },
    { ...base, rebuilt: 28, disposed: 28 },
  ];
}
const plan = terrainPlan("291/terra/01");
test("Recognize both trips, shared edges, disposal and matched returns", () => {
  assert.deepEqual(terrainChecks(plan, samples()), {
    streamed: true,
    edges: true,
    reloaded: true,
    released: true,
  });
  assert.equal(terrainChecks(plan, samples().slice(0, 3)).streamed, false);
});
test("Reject missing neighbors, height gaps, stuck controls and changed returns", () => {
  for (const [step, issue, criterion] of [
    [0, { count: 48 }, "streamed"],
    [0, { shared: 1763 }, "edges"],
    [0, { duplicates: 1 }, "streamed"],
    [1, { count: 50 }, "streamed"],
    [1, { unreleased: 1 }, "released"],
    [1, { disposed: 13 }, "released"],
    [2, { distance: 5 }, "reloaded"],
    [3, { maxSeam: 0.005 }, "edges"],
    [3, { distance: 30 }, "streamed"],
    [3, { broken: 1 }, "edges"],
    [4, { mismatched: 1 }, "reloaded"],
    [4, { rebuilt: 0 }, "reloaded"],
  ]) {
    const positions = samples();
    Object.assign(positions[step], issue);
    assert.equal(
      terrainChecks(plan, positions)[criterion],
      false,
      JSON.stringify([step, issue]),
    );
  }
});

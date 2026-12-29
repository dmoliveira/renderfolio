import test from "node:test";
import assert from "node:assert/strict";
import { trailPlan, assessTrail } from "./canopy-routes.mjs";

test("Trail inputs are specific to the four first submissions", () => {
  for (const id of [
    "268/luna/02",
    "268/sol",
    "268/toString/01",
    "260/terra/01",
    "268/astra/01/",
  ])
    assert.equal(trailPlan(id), null);
  for (const model of ["luna", "terra", "sol", "astra"]) {
    const plan = trailPlan("268/" + model + "/01");
    assert.equal(plan.model, model);
    assert.equal(new Set(plan.stops.map(([name]) => name)).size, 3);
    const visits = plan.stops.map(([name, position]) => ({
      name,
      arrived: true,
      position,
    }));
    assert.equal(assessTrail(plan, visits).trails, "passed");
    for (const incomplete of [
      [],
      visits.slice(0, 2),
      [visits[0], visits[0], visits[2]],
      visits.toReversed(),
      [...visits, visits[0]],
      visits.map((v) => ({ ...v, arrived: false })),
    ]) {
      assert.equal(assessTrail(plan, incomplete).trails, "inconclusive");
    }
  }
});
test("A nearby label alone cannot substitute for the map marker, avatar or eye", () => {
  for (const model of ["terra", "sol", "astra"]) {
    const plan = trailPlan("268/" + model + "/01");
    const visits = plan.stops.map(([name, position]) => ({
      name,
      position,
      arrived: true,
    }));
    const [x, z] = visits[2].position;
    for (const bad of [
      null,
      [],
      [x, z, null],
      [x, NaN],
      [x, Infinity],
      ["0", z],
      [x + 0.42, z + 0.4],
      [x, z + 0.501],
    ]) {
      visits[2].position = bad;
      assert.equal(assessTrail(plan, visits).trails, "inconclusive");
    }
    visits[2].position = [x + 0.25, z + 0.25];
    assert.equal(assessTrail(plan, visits).trails, "passed");
  }
});

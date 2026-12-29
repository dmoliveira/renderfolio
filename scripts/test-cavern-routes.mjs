import test from "node:test";
import assert from "node:assert/strict";
import { cavePlan, assessCave } from "./cavern-routes.mjs";

const models = ["luna", "terra", "sol", "astra"];
function visits(plan) {
  return plan.legs.map(([key, label, via]) => ({
    key,
    label,
    position: [...via.at(-1)],
    arrived: true,
    waypoints: via.length,
    linkShown: plan.model === "terra",
  }));
}
test("Cave routes select just the four matching submissions", () => {
  for (const id of [
    "286/luna/02",
    "286/terra",
    "268/astra/01",
    "286/other/01",
    "286/toString/01",
  ])
    assert.equal(cavePlan(id), null);
  for (const m of models) {
    const plan = cavePlan("286/" + m + "/01");
    assert.equal(plan.model, m);
    assert.deepEqual(plan.legs.map((v) => v[0]).sort(), [
      "east",
      "exit",
      "link",
      "return",
      "west",
    ]);
    assert.equal(assessCave(plan, visits(plan)).trails, "passed");
  }
});
test("Require every waypoint and landmark in order, including the return", () => {
  for (const m of models) {
    const p = cavePlan("286/" + m + "/01"),
      v = visits(p);
    assert.equal(assessCave(p, v.slice(0, 4)).trails, "inconclusive");
    assert.equal(assessCave(p, [...v].reverse()).trails, "inconclusive");
    for (const partial of [
      { label: "" },
      { arrived: false },
      { waypoints: 0 },
      { position: null },
      { position: [NaN, 0] },
      { position: [v[0].position[0] + 0.6, v[0].position[1]] },
    ])
      assert.equal(
        assessCave(p, [{ ...v[0], ...partial }, ...v.slice(1)]).trails,
        "inconclusive",
      );
  }
});
test("The Great Chamber also requires the shortcut to appear on Terra's map", () => {
  const plan = cavePlan("286/terra/01");
  const v = visits(plan);
  v.find((visit) => visit.key === "link").linkShown = false;
  assert.equal(assessCave(plan, v).trails, "inconclusive");
});

import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { airshipPlan, summarizeArrival, sightLines } from "./airship-route.mjs";
const ship = { group: 37, children: 8 };
const run = {
  start: { pos: [0, 38, 30], ...ship },
  flight: { pos: [0, 38, 16] },
  dock: { pos: [0, 2, 15], ...ship },
  square: { pos: [0, 2, 2], status: "Town square", ...ship },
  look: { center: [0.01, 0.004, 0.99], ...ship },
  home: { pos: [0, 38, 30] },
  rays: { hits: 66, total: 576 },
};
test("Control plans select only known first attempts", () => {
  assert.equal(airshipPlan("293/astra/01").route, "pier");
  for (const id of ["292/astra/01", "293/astra/02", "toString"])
    assert.equal(airshipPlan(id), null);
});
test("Walk to the square, face the same ship and return to flight", () => {
  const r = summarizeArrival(run);
  assert.equal(r.airship, "passed");
  assert.deepEqual([r.flown, r.walked, r.offset], [14, 13, 0]);
});
test("A visible substitute cannot stand in for the ship that landed", () => {
  const r = summarizeArrival({ ...run, look: { ...run.look, group: 45 } });
  assert.equal(r.checks.sameShip, "failed");
  assert.equal(r.airship, "failed");
});
test("A centered point can be hidden, or beyond the far plane", () => {
  const hidden = summarizeArrival({ ...run, rays: { hits: 0, total: 576 } });
  assert.equal(hidden.checks.aim, "passed");
  assert.equal(hidden.checks.sight, "failed");
  const far = summarizeArrival({
    ...run,
    look: { ...run.look, center: [0, 0, 1.1] },
  });
  assert.equal(far.checks.aim, "failed");
  assert.equal(far.checks.sight, "inconclusive");
});
test("Missing samples and invalid ray counts cannot establish a result", () => {
  for (const partial of [
    { dock: {} },
    { flight: { pos: [0, NaN, 5] } },
    { home: null },
    { square: { pos: [0, 2, 2], ...ship } },
    { rays: { hits: 577, total: 576 } },
    { rays: null },
  ]) {
    assert.equal(
      summarizeArrival({ ...run, ...partial }).airship,
      "inconclusive",
    );
  }
});
test("A square label alone is insufficient and Home must leave the dock", () => {
  const r = summarizeArrival({
    ...run,
    square: { ...run.square, pos: run.dock.pos },
    home: run.dock,
  });
  assert.equal(r.checks.square, "failed");
  assert.equal(r.checks.home, "failed");
});
test("Sight samples account for occlusion, material and clipping", () => {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(90, 16 / 9, 1, 10);
  const ship = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.PlaneGeometry(32, 18));
  hull.position.z = -5;
  ship.add(hull);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 18));
  wall.position.set(-8, 0, -3);
  scene.add(ship, wall);
  function hits() {
    scene.updateMatrixWorld();
    return sightLines(ship.id, scene, camera, THREE);
  }
  assert.deepEqual(hits(), { hits: 288, total: 576 });
  wall.visible = false;
  assert.equal(hits().hits, 576);
  wall.visible = true;
  wall.material.transparent = true;
  wall.material.opacity = 0.2;
  assert.equal(hits().hits, 576);
  wall.material.opacity = 1;
  wall.position.z = -0.5;
  assert.equal(hits().hits, 576);
  hull.position.z = -11;
  assert.equal(hits().hits, 0);
  ship.visible = false;
  assert.equal(hits(), null);
});

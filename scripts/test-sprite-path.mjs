import test from "node:test";
import assert from "node:assert/strict";
import { routeMetrics } from "./sprite-path.mjs";
function trip(w, h, shear = 0) {
  const corners = [
    [shear, 0],
    [shear + w, 0],
    [w, h],
    [0, h],
    [shear, 0],
  ];
  const samples = [];
  for (let i = 1; i < 5; i++)
    for (let j = 0; j <= 30; j++) {
      const [x, y] = corners[i - 1],
        [u, v] = corners[i];
      samples.push({ x: x + ((u - x) * j) / 30, y: y + ((v - y) * j) / 30 });
    }
  return samples;
}
test("Detect a square regardless of direction", () => {
  for (const points of [trip(90, 90), trip(90, 90).reverse()]) {
    const a = routeMetrics(points);
    assert.equal(a.square, true);
    assert.equal(a.ratio, 1);
    assert.deepEqual(a.angles, [90, 90, 90, 90]);
  }
});
test("Separate a closed walk from a square screen projection", () => {
  for (const points of [trip(120, 80), trip(90, 90, 24)]) {
    const a = routeMetrics(points);
    assert.equal(a.cycle, true);
    assert.equal(a.square, false);
  }
});
test("Reject shortcuts, missing legs, corner jumps and invalid observations", () => {
  const walk = trip(100, 100);
  assert.equal(routeMetrics(walk.slice(0, 100)).cycle, false);
  assert.equal(
    routeMetrics([...walk.slice(0, 20), ...walk.slice(41)]).square,
    false,
  );
  assert.equal(
    routeMetrics(walk.map((p, i) => (i === 12 ? { x: 50, y: 20 } : p))).square,
    false,
  );
  assert.equal(routeMetrics(walk.filter((_, i) => i % 31 < 5)).square, false);
  assert.equal(routeMetrics(trip(3, 60)), null);
  assert.equal(routeMetrics([...walk, { x: NaN, y: 1 }]), null);
});

import test from "node:test";
import assert from "node:assert/strict";
import { poleShadow, assessDaylight } from "./daylight.mjs";
const reading = (hour, direction) => ({
  hour,
  direction,
  active: true,
  pose: { position: [0, 2, 4], rotation: [0, 0, 0, 1] },
});
const day = () => [
  reading(6, [-4, 2, 0]),
  reading(12, [0, 5, 0]),
  reading(18, [4, 2, 0]),
  reading(6, [-4, 2, 0]),
];
test("Shadow lengths use relative height and the direction away from the sun", () => {
  assert.deepEqual(poleShadow([6, 2, -8]), { tip: [-3, 4], length: 5 });
  assert.deepEqual(poleShadow([3, 1, -4]), poleShadow([6, 2, -8]));
  for (const bad of [
    [],
    null,
    [0, 0, 0],
    [2, -1, 3],
    [2, Infinity, 3],
    [NaN, 3, 1],
    [1, 1, 1, 1],
  ])
    assert.equal(poleShadow(bad), null);
});
test("Sun movement and return require active shadows with a fixed camera", () => {
  const r = assessDaylight(day());
  assert.equal(r.sun, "passed");
  assert.equal(r.swing, 180);
  assert.equal(r.restored, 0);
  assert.equal(assessDaylight(day().slice(1)).sun, "inconclusive");
  for (const change of [
    (s) => (s[1].active = false),
    (s) => (s[2].pose.position[0] += 1),
    (s) => (s[2].pose.rotation = [0, 1, 0, 0]),
    (s) => (s[0].hour = 10),
    (s) => (s[2].direction = [-4, 2, 0]),
    (s) => (s[1].direction = [0, 1, 4]),
    (s) => (s[3].direction = [-3, 2, 0]),
    (s) => (s[2].direction = null),
    (s) => (s[2] = null),
  ]) {
    const s = day();
    change(s);
    assert.equal(assessDaylight(s).sun, "inconclusive");
  }
});

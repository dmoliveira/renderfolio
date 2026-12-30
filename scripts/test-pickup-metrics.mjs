import { test } from "node:test";
import assert from "node:assert/strict";
import { contactMetrics, speedEstimate } from "./pickup-metrics.mjs";

test("Observe marker and painted fox separately at a cut or a fade", () => {
  const drawn = { gem: { center: [40, 70], width: 30, alpha: 0.6 }, time: 9 };
  const hidden = { gem: null, anchor: [43, 74], paintedDistance: 12, time: 10 };
  const stats = contactMetrics(drawn, hidden);
  assert.equal(stats.gap, 5);
  assert.equal(stats.normalized, 1 / 6);
  assert.equal(stats.paintedDistance, 12);
  assert.deepEqual(
    contactMetrics(drawn, { ...hidden, gem: { ...drawn.gem, alpha: 0 } }),
    stats,
  );
  assert.equal(contactMetrics(drawn, { ...hidden, gem: drawn.gem }), null);
  assert.equal(contactMetrics(drawn, { ...hidden, anchor: null }), null);
  assert.equal(contactMetrics(hidden, hidden), null);
});

test("Speed calculations apply the same cap at both settings and reject loops", () => {
  const values = [
    [50, 0],
    [100, 50],
    [200, 110],
    [220, 130],
    [232, 142],
  ];
  assert.equal(speedEstimate(values, 60), 1);
  assert.equal(
    speedEstimate(
      values.map(([x, y]) => [x, y / 4]),
      60,
    ),
    0.25,
  );
  assert.equal(speedEstimate(values.slice(0, 4), 60), null);
  assert.equal(speedEstimate([...values, [254, 0]], 60), null);
});
test("Equal rectangle centers do not imply a centered gem", () => {
  const before = {
    gem: {
      center: [40, 30],
      width: 40,
      alpha: 1,
      crystal: { center: [40, 38], width: 24 },
    },
  };
  const m = contactMetrics(before, { anchor: [40, 30] });
  assert.equal(m.gap, 0);
  assert.equal(m.ink.gap, 8);
  assert.equal(m.ink.normalized, 1 / 3);
  assert.equal(
    contactMetrics({ gem: { ...before.gem, width: 0 } }, { anchor: [40, 30] }),
    null,
  );
});

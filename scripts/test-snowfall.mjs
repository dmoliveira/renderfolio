import assert from "node:assert/strict";
import test from "node:test";
import { snowChanges, snowPlan, snowReading } from "./snowfall.mjs";

const sample = (z, tracks, opacity, height) => ({
  pose: { position: [0, 1, z], rotation: [0, 0, 0, 1] },
  tracks,
  first: tracks ? { id: 1, opacity } : null,
  roofs: [{ id: 7, value: height }],
});
const walk = () => [
  sample(0, 10, 1, 0),
  sample(4, 14, 1, 0),
  sample(4, 14, 0.8, 0.15),
];

test("First Tracks uses only known combinations of controls and geometry", () => {
  assert.equal(snowPlan("270/luna/01"), null);
  assert.equal(snowPlan("270/astra/03"), null);
  assert.equal(snowPlan("271/sol/02"), null);
  assert.equal(snowPlan("constructor"), null);
  assert.equal(snowPlan("270/terra/02").automatic, true);
  assert.equal(snowPlan("270/luna/02").automatic, false);
});
test("The walk and stationary interval are separate measurements", () => {
  const result = snowChanges(walk());
  assert.equal(result.snow, "measured");
  assert.equal(result.added, 4);
  assert.equal(result.softened, true);
  assert.deepEqual(result.raised, [{ id: 7, from: 0, to: 0.15 }]);
  for (const samples of [
    [],
    [null, ...walk()],
    walk().slice(0, 2),
    [...walk().slice(0, 2), sample(8, 14, 0.5, 0.3)],
    [walk()[1], ...walk().slice(1)],
  ]) {
    assert.equal(snowChanges(samples).snow, "inconclusive");
  }
});
test("Track disposal, first-mark identity, color and opacity are distinguished", () => {
  const a = walk();
  a[2] = sample(4, 0, 0, 0);
  assert.equal(snowChanges(a).softened, true);
  a[2] = sample(4, 9, 0.1, 0);
  a[2].first.id = 21;
  assert.equal(snowChanges(a).softened, null);
  a[2].first = { id: 1, first: [0.4, 0.5, 0.6] };
  a[1].first = { id: 1, first: [0.3, 0.4, 0.5] };
  assert.equal(snowChanges(a).softened, true);
  a[1].first.first[2] = 0.7;
  assert.equal(snowChanges(a).softened, false);
  a[2].roofs = [{ id: 6, value: 2 }];
  assert.deepEqual(snowChanges(a).raised, []);
});
test("Only the archived snow buffer counts, with its active draw range", () => {
  const points = (count, draw) => ({
    isPoints: true,
    geometry: {
      attributes: { position: { count } },
      drawRange: { count: draw },
    },
  });
  const objects = [points(7300, 465), points(1400, Infinity), points(15, 7)];
  globalThis.window = {
    __renderfolioScene: { traverseVisible: (fn) => objects.forEach(fn) },
  };
  globalThis.document = { querySelector: () => null };
  try {
    assert.equal(snowReading(snowPlan("270/astra/02")).flakes, 465);
    assert.equal(snowReading(snowPlan("270/terra/01")).flakes, 1400);
    assert.equal(snowReading(snowPlan("270/sol/01")).flakes, 0);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

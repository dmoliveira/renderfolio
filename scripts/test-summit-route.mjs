import { test } from "node:test";
import assert from "node:assert/strict";
import { summitPlan, viewChange, summarizeClimb } from "./summit-route.mjs";
const sample = () => ({
  route: Array.from({ length: 21 }, (_, i) => ({
    pct: i * 5,
    place:
      i === 20
        ? "Summit shrine"
        : i > 8
          ? "Winding ascent"
          : i > 3
            ? "River crossing"
            : "Valley",
  })),
  peak: { pct: 100, pos: [0, 20, 0], dir: [0, 0, -1] },
  back: { pos: [0, 20, 0], dir: [0, 0.6, 0.8] },
  valley: [0, 5],
  returned: { pct: 0 },
});
test("Dispatch only known five-minute controls", () => {
  assert(summitPlan("292/terra/01"));
  for (const id of [
    "292/terra/02",
    "291/luna/01",
    "292/unknown/01",
    "constructor",
  ])
    assert.equal(summitPlan(id), null);
});
test("Turn includes pitch, direction to valley uses the horizontal plane", () => {
  const x = sample();
  const d = summarizeClimb(x);
  assert.equal(d.summit, "passed");
  assert.equal(d.distinctProgress, 21);
  assert.equal(d.view.valleyCosine, 1);
  assert(Math.abs(d.view.turnDegrees - 143.13) < 0.01);
  assert.equal(
    summarizeClimb({ ...x, valley: [0, -5] }).checks.towardValley,
    "failed",
  );
  assert.equal(
    summarizeClimb({ ...x, returned: { pct: 100 } }).checks.home,
    "failed",
  );
  assert.equal(viewChange(x.peak, x.back, [0, 0]).valleyCosine, null);
  assert.equal(
    viewChange(x.peak, { ...x.back, dir: [0, 1, 0] }, x.valley).valleyCosine,
    null,
  );
  assert.equal(
    viewChange(x.peak, { ...x.back, dir: [0, 0, 0] }, x.valley),
    null,
  );
});
test("A skipped or unobserved stage is inconclusive and a reversed climb fails", () => {
  const x = sample();
  const early = summarizeClimb({ route: x.route.slice(0, -1) });
  assert.equal(early.summit, "inconclusive");
  assert.equal(early.view, null);
  x.route[11].pct = 43;
  assert.equal(summarizeClimb(x).checks.progress, "failed");
  for (const r of x.route) if (r.place === "River crossing") r.place = "Valley";
  assert.equal(summarizeClimb(x).checks.route, "inconclusive");
  const y = sample();
  for (const r of y.route)
    r.place =
      r.place === "River crossing"
        ? "Winding ascent"
        : r.place === "Winding ascent"
          ? "River crossing"
          : r.place;
  assert.equal(summarizeClimb(y).checks.route, "failed");
});

test("Use the actual arrival label when the progress meter rounds up first", () => {
  const x = sample();
  x.route.at(-1).place = "Winding ascent";
  assert.equal(summarizeClimb(x).checks.route, "inconclusive");
  x.peak.place = "Summit shrine";
  assert.equal(summarizeClimb(x).checks.route, "passed");
});

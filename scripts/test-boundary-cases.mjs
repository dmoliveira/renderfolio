import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calendarCases,
  intersectingTiles,
  tileCases,
  summarizeCases,
} from "./boundary-cases.mjs";

test("New York skipped and repeated hours stay separate from ordinary minutes", () => {
  const all = calendarCases();
  assert.equal(all.length, 2910);
  assert.equal(new Set(all.map((x) => x.start)).size, all.length);
  const groups = Object.groupBy(all, (c) => c.group);
  assert.equal(groups.gap.length, 60);
  assert.equal(groups.fold.length, 60);
  assert.equal(groups.rollover.length, 30);
  const output = ({ expected }) =>
    new Date(expected).toISOString().slice(0, 16);
  assert.equal(output(groups.gap[0]), "2026-03-08T07:00");
  assert.equal(output(groups.gap.at(-1)), "2026-03-08T07:59");
  assert.equal(output(groups.fold[0]), "2026-11-01T05:00");
  assert.equal(output(groups.fold.at(-1)), "2026-11-01T05:59");
  // 23:59 in New York on Jan 1 is Jan 2 in UTC.
  assert.equal(output(groups.rollover.at(-1)), "2027-01-02T04:59");
  const legacy = all.map((x) => x.start + 86400000);
  const r = summarizeCases(all, legacy);
  assert.equal(r.spring.mismatches, 21 * 60);
  assert.equal(r.fall.mismatches, 22 * 60);
  assert.equal(r.rollover.mismatches, 0);
  const policy = (c) => (c.group === "gap" ? "RangeError" : c.expected);
  assert.equal(summarizeCases(all, all.map(policy), policy).gap.mismatches, 0);
  assert.equal(summarizeCases(all, all.map(policy)).gap.mismatches, 60);
});

test("Check positive area on both axes, including negative exact boundaries", () => {
  assert.deepEqual(intersectingTiles([-16, -16, 16, 16]), [[-1, -1]]);
  assert.deepEqual(intersectingTiles([-16, -16, 16, 0.0]), []);
  assert.deepEqual(intersectingTiles([3, 1, 0, 20]), []);
  assert.deepEqual(intersectingTiles([-0.25, -0.25, 0.5, 0.5]), [
    [-1, -1],
    [0, -1],
    [-1, 0],
    [0, 0],
  ]);
  assert.deepEqual(intersectingTiles([16 - 1 / 1024, 0, 1 / 1024, 16]), [
    [0, 0],
  ]);
  assert.throws(() => intersectingTiles([95, 0, 2, 16]), /reference grid/);
});

test("Deterministic tile sample catches an inclusive upper endpoint and incomplete replays", () => {
  const cases = tileCases();
  assert.equal(cases.length, 3207);
  assert.deepEqual(tileCases(), cases);
  assert.equal(new Set(cases.map((c) => c.box.join(","))).size, cases.length);
  const actual = cases.map((c) => c.expected);
  const first = cases[0];
  assert.equal(first.group, "contact");
  actual[0] = [
    ...first.expected,
    [first.expected[0][0] + 1, first.expected[0][1]],
  ];
  const r = summarizeCases(cases, actual);
  assert.equal(r.contact.mismatches, 1);
  assert.deepEqual(r.contact.example.input, first.box);
  assert.equal(r.mixed.mismatches, 0);
  assert.throws(() => summarizeCases(cases, actual.slice(1)));
});

test("Legacy inclusive tile range disagrees on 356 nonempty boxes and 147 empty boxes", () => {
  function originalRange([x, y, w, h]) {
    const cells = [];
    for (let j = Math.floor(y / 16); j <= Math.floor((y + h) / 16); j++)
      for (let i = Math.floor(x / 16); i <= Math.floor((x + w) / 16); i++)
        cells.push([i, j]);
    return cells;
  }
  const cases = tileCases();
  const groups = summarizeCases(
    cases,
    cases.map((c) => originalRange(c.box)),
  );
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(groups).map(([key, g]) => [key, g.mismatches]),
    ),
    {
      contact: 196,
      empty: 147,
      corner: 98,
      negative: 32,
      subpixel: 0,
      mixed: 30,
    },
  );
  assert.deepEqual(originalRange([0, 0, 16, 16]), [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]);
  assert.deepEqual(intersectingTiles([0, 0, 16, 16]), [[0, 0]]);
});

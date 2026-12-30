import assert from "node:assert/strict";
import { test } from "node:test";
import {
  seating,
  wrongWitnesses,
  timeline,
  truthTable,
  classifiers,
} from "./logic-cases.mjs";

test("Only the left-end alternative returns when Eli's clue is removed", () => {
  const { tried, full, relaxed } = seating();
  assert.equal(tried, 120);
  assert.deepEqual(full, [["Ana", "Ben", "Eli", "Dev", "Cy"]]);
  assert.deepEqual(relaxed, [...full, ["Eli", "Ana", "Ben", "Dev", "Cy"]]);
});
test("Of all same-day arrival minutes only 10:09 has exactly one false statement", () => {
  const day = Array.from({ length: 1440 }, (_, i) => i);
  assert.deepEqual(
    day.filter((m) => wrongWitnesses(m).length === 1),
    [609],
  );
  assert.deepEqual(wrongWitnesses(609), ["Kit"]);
  assert.deepEqual(wrongWitnesses(612), ["Ira", "Jo", "Kit"]);
  assert.deepEqual(wrongWitnesses(613), ["Ira", "Jo"]);
});
test("Opening night is consistent with a 110-minute performance", () => {
  const t = timeline();
  assert.deepEqual(Object.values(t), [1155, 1165, 1190, 1235, 1255, 1300]);
  assert.equal(t.end - t.curtain, 110);
  assert.equal(t.curtain - t.rehearsalEnd, 25);
  assert.equal(t.rehearsalEnd - Math.max(t.doors, 19 * 60 + 20), 5);
  assert.equal(timeline(t.end + 5).curtain, t.curtain + 5);
});
test("All assignments and all subsets give two maxima and no four-way witness", () => {
  const { rows, sets, maxima } = truthTable();
  assert.deepEqual(
    rows.map((r) => r.truth),
    ["BC", "CD", "ABD", "ACD"],
  );
  assert.equal(new Set(sets.map((x) => x.subset)).size, 16);
  assert.deepEqual(sets.find((x) => x.subset === "ABCD").witnesses, []);
  assert.deepEqual(maxima, [
    { subset: "ABD", witnesses: ["10"] },
    { subset: "ACD", witnesses: ["11"] },
  ]);
});
test("Only odd prime fits the twelve observations among the four menu choices", () => {
  const r = classifiers();
  assert.deepEqual(r.oddPrime.positives, [3, 5, 7, 11]);
  assert.deepEqual(r.oddPrime.errors, []);
  assert.deepEqual(r.odd.errors, [1, 9]);
  assert.deepEqual(r.prime.errors, [2]);
  assert.deepEqual(r.nonMultiple.errors, [1, 2, 3, 4, 8, 10]);
});

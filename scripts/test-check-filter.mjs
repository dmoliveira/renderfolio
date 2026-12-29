import test from "node:test";
import assert from "node:assert/strict";
import { filterChecks } from "../src/check-filter.js";
const make = (prompt, model, ...states) => ({
  id: prompt + "/" + model,
  prompt,
  test: { checks: states.map((status) => ({ status })) },
});
const a = make("1", "a", "passed", "failed", "inconclusive"),
  b = make("1", "b", "passed"),
  c = make("1", "c", "inconclusive"),
  d = make("1", "d", "passed");
const none = [
  { id: "2/a", prompt: "2" },
  { id: "2/b", prompt: "2", test: {} },
  make("2", "c"),
  make("2", "d"),
];
const good = ["a", "b", "c", "d"].map((model) =>
  make("3", model, "passed", "passed"),
);
const runs = [a, b, c, d, ...none, ...good];
test("An absent report differs from all passed, even with a passing browser check", () => {
  const f = (s) => filterChecks(runs, s, false);
  assert.deepEqual(f("passed").rows, [b, d, ...good]);
  assert.deepEqual(f("missing").rows, none);
  assert.deepEqual(f("review").rows, [a, c]);
  assert.deepEqual(f("failed").rows, [a]);
  assert.deepEqual(f("inconclusive").rows, [a, c]);
  assert.equal(f("checked").rows.length, 8);
  assert.equal(f("review").review, 2);
});
test("Matched selections preserve all models and count distinct prompts", () => {
  for (const key of ["failed", "inconclusive", "review"]) {
    const f = filterChecks(runs, key, true);
    assert.deepEqual(f.rows, [a, b, c, d]);
    assert.deepEqual([f.checked, f.total, f.review], [2, 3, 1]);
  }
  assert.deepEqual(filterChecks(runs, "passed", true).rows, good);
  assert.deepEqual(filterChecks(runs, "missing", true).rows, none);
  const mixed = [...good.slice(0, 3), make("3", "d")];
  assert.equal(filterChecks(mixed, "passed", true).rows.length, 0);
  assert.equal(filterChecks(mixed, "missing", true).rows.length, 0);
  assert.equal(filterChecks(mixed, "checked", true).rows.length, 4);
});
test("Preserve input order, handle an empty table and ignore unknown deep-link values", () => {
  const interleaved = [a, ...good, d, ...none, c, b];
  assert.deepEqual(filterChecks(interleaved, "review", true).rows, [
    a,
    d,
    c,
    b,
  ]);
  for (const key of ["", "junk", "__proto__", "toString"]) {
    const f = filterChecks(runs, key, false);
    assert.equal(f.scope, "");
    assert.equal(f.rows, runs);
  }
  const empty = filterChecks([], "review", true);
  assert.equal(empty.scope, "review");
  assert.ok(empty.choices.every((o) => o.count === 0));
});

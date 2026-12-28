import assert from "node:assert/strict";
import { comparableTiming } from "../src/timing.js";

assert.equal(comparableTiming({ seconds: 300 }), true);
assert.equal(comparableTiming({ seconds: 300, wallSeconds: 305 }), true);
assert.equal(comparableTiming({ seconds: 300, wallSeconds: 336.36 }), false);
assert.equal(comparableTiming({ seconds: 300, wallClockAdjusted: true }), false);
console.log("Timing comparison checks passed");

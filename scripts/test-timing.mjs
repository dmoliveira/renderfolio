import assert from "node:assert/strict";
import { comparableTiming, timingGap } from "../src/timing.js";

assert.equal(timingGap({ seconds: 300 }), null);
assert.equal(timingGap({ seconds: 300, wallSeconds: 306.25 }), 6.25);
assert.equal(comparableTiming({ seconds: 300 }), true);
assert.equal(comparableTiming({ seconds: 300, wallSeconds: 305 }), true);
assert.equal(comparableTiming({ seconds: 300, wallSeconds: 336.36 }), false);
assert.equal(comparableTiming({ seconds: 300, wallClockAdjusted: true }), false);
assert.equal(comparableTiming({ seconds: 300, timingComparable: false }), false);
assert.equal(comparableTiming({ seconds: 300, timingComparable: true }), true);
console.log("Timing comparison checks passed");

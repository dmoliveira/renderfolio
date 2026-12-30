import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PNG } from "pngjs";
import { poses } from "./scarf-points.mjs";
import { scarfMetrics, locatePose } from "./scarf-metrics.mjs";
const tasks = JSON.parse(
  readFileSync(new URL("../prompts/index.json", import.meta.url)),
);
const task = tasks.find((t) => t.id === "341");
const file = readFileSync(new URL("../public/" + task.asset, import.meta.url));
const { data, width, height } = PNG.sync.read(file);
test("All 70 sample points point into the pinned Run and Jump poses", () => {
  assert.equal(createHash("sha256").update(file).digest("hex"), task.assetHash);
  assert.deepEqual([width, height], [1536, 1024]);
  assert.equal(poses.length, 14);
  const seen = new Set();
  for (const { name, samples } of poses) {
    assert.equal(samples.length, 5, name);
    for (const [x, y, color] of samples) {
      const i = (y * width + x) * 4;
      assert.equal(data.subarray(i, i + 3).toString("hex"), color, name);
      seen.add(i);
    }
    const [x, y] = samples[0],
      i = (y * width + x) * 4;
    assert.ok(data[i] > 170 && data[i + 1] < 76 && data[i + 2] < 90, name);
  }
  assert.equal(seen.size, 70);
});
function mock() {
  const rect = { x: 210, y: 285, w: 48, h: 48 };
  const before = Buffer.alloc(rect.w * rect.h * 4);
  const offset = ([x, y]) => 4 * ((y - rect.y) * rect.w + x - rect.x);
  const locations = poses[0].samples.map((sample) => {
    const i = offset(sample);
    before.write(sample[2] + "ff", i, "hex");
    return i;
  });
  return { rect, before, after: Buffer.from(before), locations };
}
test("Color shifts, coverage and alpha changes are independent", () => {
  const {
    rect,
    before,
    after,
    locations: [s, f],
  } = mock();
  after[s] -= 18;
  after[f] -= 3;
  after[0] = 100; // hidden pixel
  const same = scarfMetrics(rect, before, after);
  assert.equal(same.scarfChanged, false);
  assert.equal(same.visibleColorChanges, 1);
  assert.equal(same.stable, 4);
  assert.equal(same.alphaChanges, 0);
  after[s]--;
  after[f]--;
  after[7] = 255;
  const changed = scarfMetrics(rect, before, after);
  assert.equal(changed.scarfChanged, true);
  assert.equal(changed.stable, 3);
  assert.equal(changed.alphaChanges, 1);
  assert.equal(changed.visibleColorChanges, 2);
  after[s + 3] = 0;
  assert.equal(scarfMetrics(rect, before, after).scarfChanged, false);
});
test("Partial controls are counted explicitly and a missing pose is inconclusive", () => {
  const {
    rect,
    before,
    after,
    locations: [, f, b],
  } = mock();
  before[f + 3] = 0;
  assert.equal(scarfMetrics(rect, before, after).controls, 3);
  before[b] ^= 128;
  assert.equal(scarfMetrics(rect, before, after), null);
  assert.equal(scarfMetrics({ ...rect, x: rect.x + 1 }, before, after), null);
  assert.equal(
    scarfMetrics({ x: 0, y: 0, w: width, h: height }, data, data),
    null,
  );
  assert.throws(
    () => scarfMetrics({ ...rect, x: -1 }, before, after),
    RangeError,
  );
  assert.throws(
    () => scarfMetrics(rect, before, after.subarray(4)),
    RangeError,
  );
});

test("Locate all fourteen source crops even when the scarf is a different color", () => {
  for (const { name, samples } of poses) {
    const [u, v] = samples[0];
    const x = Math.min(...samples.map((s) => s[0])) - 10,
      y = Math.min(...samples.map((s) => s[1])) - 10;
    const w = Math.max(...samples.map((s) => s[0])) - x + 8,
      h = Math.max(...samples.map((s) => s[1])) - y + 8;
    const crop = Buffer.alloc(w * h * 4);
    for (let i = 0; i < h; i++)
      data.copy(
        crop,
        4 * i * w,
        ((y + i) * width + x) * 4,
        ((y + i) * width + x + w) * 4,
      );
    const shifted = Buffer.from(crop);
    shifted.write("00ff00ff", 4 * ((v - y) * w + u - x), "hex");
    const rect = { name, x, y, w, h, anchors: 4 };
    assert.deepEqual(locatePose(w, h, crop), rect, name);
    assert.deepEqual(locatePose(w, h, shifted), rect, name);
    assert.equal(scarfMetrics(rect, crop, shifted).scarfChanged, true);
  }
});

test("Decline missing and duplicate registrations", () => {
  const {
    before,
    rect: { w, h },
    locations,
  } = mock();
  const pair = Buffer.concat([before, before]);
  assert.equal(locatePose(w, 2 * h, pair), null);
  for (const i of locations.slice(1, 3)) before[i + 3] = 0;
  assert.equal(locatePose(w, h, before), null);
  assert.throws(() => locatePose(w, h, pair), /Invalid pose buffer/);
});
test("A hole in the extraction stays distinct from an alpha edit", () => {
  const { rect, before, after, locations } = mock();
  before[locations[4] + 3] = after[locations[4] + 3] = 0;
  const m = scarfMetrics(rect, before, after);
  assert.equal(m.alphaChanges, 0);
  assert.equal(m.controls, 3);
  assert.deepEqual(m.points[4], {
    key: "face",
    observed: false,
    originalAlpha: 0,
    resultAlpha: 0,
  });
});

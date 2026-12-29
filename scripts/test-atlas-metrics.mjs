import { test } from "node:test";
import assert from "node:assert/strict";
import { observePacking, atlasMetrics, packingPass } from "./atlas-metrics.mjs";
const box = (x, y, w = 2, h = 2) => ({ x, y, w, h });
test("Clear borders and content area", () => {
  assert.deepEqual(atlasMetrics(12, 6, [box(2, 2), box(8, 2)]), {
    width: 12,
    height: 6,
    pieces: 2,
    sizes: 1,
    minimumEdge: 2,
    minimumGap: 4,
    overlaps: 0,
    gapsBelowTwo: 0,
    gapsBelowFour: 0,
    used: 8,
    waste: 100 * (1 - 8 / 72),
  });
});
test("Distinguish a shared gap from separate borders", () => {
  const t = atlasMetrics(16, 16, [box(2, 2, 3), box(7, 2)]);
  assert.equal(t.minimumGap, 2);
  assert.equal(t.gapsBelowTwo, 0);
  assert.equal(t.gapsBelowFour, 1);
  assert.equal(t.sizes, 2);
});
test("Sharing a boundary is different from covering another rectangle", () => {
  const t = atlasMetrics(12, 10, [box(1, 2), box(3, 2), box(2, 2)]);
  assert.equal(t.minimumGap, -1);
  assert.equal(t.overlaps, 2);
  assert.equal(t.waste, null);
});
test("Reject non-integer and unbounded values. Report pieces outside the sheet.", () => {
  for (const x of [1.1, Infinity, NaN])
    assert.throws(() => atlasMetrics(8, 8, [box(x, 0), box(4, 4)]), RangeError);
  const t = atlasMetrics(16, 16, [box(2, 2), box(15, 15)]);
  assert.equal(t.minimumEdge, -1);
  assert.equal(t.waste, null);
});

import { runInNewContext } from "node:vm";

test("Only a complete unscaled packing pass counts, even during redraw", () => {
  class Context {
    canvas = { id: "atlas", width: 300, height: 100 };
    transform = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    getTransform() {
      return this.transform;
    }
    drawImage() {}
    putImageData() {}
    clearRect() {}
    reset() {}
  }
  const window = { top: {} };
  runInNewContext("(" + observePacking.toString() + ")()", {
    window,
    CanvasRenderingContext2D: Context,
  });
  const ctx = new Context();
  const stamp = { width: 16, height: 16 };
  for (let i = 0; i < 12; i++) ctx.drawImage(stamp, 2 + 20 * i, 3);
  ctx.drawImage(stamp, 12, 50, 8, 8); // thumbnail
  ctx.clearRect(0, 0, 10, 10);
  ctx.drawImage(stamp, 2, 50);
  assert.equal(window.__packing()[0].items.length, 13);
  ctx.clearRect(0, 0, 300, 100);
  for (let i = 0; i < 6; i++) ctx.putImageData(stamp, 2 + 20 * i, 5);
  assert.equal(window.__packing()[0].items.length, 13);
  for (let i = 6; i < 12; i++)
    ctx.drawImage(
      { width: 600, height: 600 },
      0,
      20,
      16,
      16,
      2 + 20 * i,
      5,
      16,
      16,
    );
  const packed = window.__packing()[0];
  assert.equal(packed.items.length, 12);
  assert.equal(
    atlasMetrics(packed.width, packed.height, packed.items).minimumGap,
    4,
  );
  ctx.reset();
  ctx.transform.e = 4;
  ctx.transform.f = 6;
  for (let i = 0; i < 12; i++) ctx.drawImage(stamp, 2 + 20 * i, 3);
  assert.equal(window.__packing()[0].items[0].x, 6);
  assert.equal(window.__packing()[0].items[0].y, 9);
});

test("Reassigning width starts a new pass on an offscreen atlas", () => {
  class Canvas {
    #width = 300;
    height = 100;
    set width(value) {
      this.#width = value;
    }
    get width() {
      return this.#width;
    }
  }
  class OffscreenContext {
    canvas = new Canvas();
    putImageData() {}
  }
  const window = { top: {} };
  runInNewContext("(" + observePacking.toString() + ")()", {
    window,
    CanvasRenderingContext2D: class {},
    OffscreenCanvas: Canvas,
    OffscreenCanvasRenderingContext2D: OffscreenContext,
  });
  const c = new OffscreenContext();
  const data = { width: 64, height: 64 };
  for (let pass = 0; pass < 2; pass++) {
    c.canvas.width = 300;
    for (let i = 0; i < 12; i++)
      c.putImageData(data, 2 + i * 20, pass * 20, -3, 2, 19, 16);
  }
  const { items } = window.__packing()[0];
  assert.equal(items.length, 12);
  assert.deepEqual(
    { ...items[0] },
    { x: 2, y: 22, w: 16, h: 16, method: "write" },
  );
  assert.equal(atlasMetrics(300, 100, items).minimumGap, 4);
});

test("Wide forest panels count at their native size, and an oversized trace is inconclusive", () => {
  class Context {
    canvas = { width: 700, height: 320 };
    putImageData() {}
  }
  const window = { top: {} };
  runInNewContext("(" + observePacking.toString() + ")()", {
    window,
    CanvasRenderingContext2D: Context,
  });
  const ctx = new Context();
  ctx.putImageData({ width: 600, height: 160 }, 2, 2);
  for (let i = 0; i < 11; i++)
    ctx.putImageData({ width: 16, height: 16 }, 2 + i * 20, 180);
  const p = packingPass(window.__packing()[0]);
  assert.equal(p.pieces, 12);
  assert.equal(p.used, 600 * 160 + 11 * 256);
  for (let i = 0; i < 501; i++)
    ctx.putImageData({ width: 16, height: 16 }, 2, 180);
  const overflow = packingPass(window.__packing()[0]);
  assert.equal(overflow.truncated, true);
  assert.equal(overflow.pieces, undefined);
});

test("Only an exact, ordered draw-then-mask pass may count as a single layout", () => {
  const draw = Array.from({ length: 12 }, (_, i) => ({
    ...box(2 + i * 20, 2, 16, 16),
    method: "draw",
  }));
  const writes = draw.map((b) => ({ ...b, method: "write" }));
  const measure = (items) => packingPass({ width: 240, height: 20, items });
  const p = measure([...draw, ...writes]);
  assert.equal(p.pieces, 12);
  assert.equal(p.totalWrites, 24);
  assert.equal(p.used, p.beforeMask.used);
  assert.equal(p.minimumGap, 4);
  for (const other of [
    draw,
    [...writes].reverse(),
    writes.slice(1),
    [...writes.slice(1), writes[0]],
    writes.map((b, i) => ({ ...b, x: b.x + (i === 3 ? 1 : 0) })),
  ]) {
    const q = measure([...draw, ...other]);
    assert.equal(q.pieces, 12 + other.length);
    assert.ok(q.overlaps > 0);
    assert.equal(q.waste, null);
  }
});

import { inventoryMetrics } from "./atlas-inventory.mjs";
test("Match reported placements to one observed pass without double counting or discarding a clip", () => {
  const a = box(2, 2),
    b = box(8, 2);
  const frames = [a, b].map((r) => ({
    source: r,
    atlas: r,
    pivot: { x: 1, y: 2 },
  }));
  const check = (changes = {}, items = [a, a]) =>
    inventoryMetrics(
      { width: 12, height: 6, frames, percent: 88.9, ...changes },
      [
        { width: 12, height: 6, items },
        { width: 12, height: 6, items: [b] },
      ],
    );
  const info = check();
  assert.equal(info.matched, 1);
  assert.equal(info.validSources, 2);
  assert.equal(info.validPivots, 2);
  assert.equal(info.distinctSources, 2);
  assert.equal(info.consistent, true);
  assert.equal(check({ percent: 88.8 }).consistent, false);
  assert.equal(check({}, [b, a]).matched, 2);
  frames[0].source = box(1535, 8);
  frames[1].pivot = { x: 1, y: -1 };
  assert.equal(check().validSources, 1);
  assert.equal(check().validPivots, 1);
  frames[1].atlas = a;
  assert.equal(check().consistent, false);
});

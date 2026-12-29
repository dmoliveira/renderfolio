import { observeSheet } from "./observe-sheet.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
test("Observe direct image crops and exact copies, leaving transform, arguments and return values alone", (t) => {
  class Context {
    constructor() {
      this.canvas = { isConnected: true, width: 1536, height: 1024 };
      this.a = 1;
    }
    getTransform() {
      return { a: this.a, b: 0, c: 0, d: 1, e: 0, f: 0 };
    }
    getImageData(...args) {
      return args;
    }
    drawImage(...args) {
      return args;
    }
    putImageData(...args) {
      return args;
    }
  }
  class Source {
    naturalWidth = 1536;
    naturalHeight = 1024;
    src = "forest.png";
  }
  globalThis.window = { top: {} };
  globalThis.CanvasRenderingContext2D = Context;
  globalThis.HTMLImageElement = Source;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.CanvasRenderingContext2D;
    delete globalThis.HTMLImageElement;
  });
  observeSheet({ sheetWidth: 1536, sheetHeight: 1024 });
  const src = new Source(),
    ctx = new Context();
  assert.deepEqual(ctx.drawImage(src, 0, 0), [src, 0, 0]);
  assert.deepEqual(ctx.getImageData(375, 138, 66, 52), [375, 138, 66, 52]);
  ctx.getImageData(375, 138, 66, 52);
  const scaled = new Context();
  scaled.a = 2;
  scaled.drawImage(src, 0, 0);
  scaled.getImageData(1, 2, 3, 4);
  const screen = new Context();
  screen.canvas.width = 500;
  screen.drawImage(ctx.canvas, 377, 208, 70, 53, 1, 2, 3, 4);
  screen.drawImage(ctx.canvas, 377, 208, 70, 53, 4, 5, 6, 7);
  const pixels = {
    width: 3,
    height: 1,
    data: new Uint8Array([1, 2, 3, 0, 4, 5, 6, 80, 7, 8, 9, 255]),
  };
  assert.deepEqual(ctx.putImageData(pixels, 0, 0), [pixels, 0, 0]);
  const sample = window.__sheetSample();
  assert.deepEqual(sample.sources, ["forest.png"]);
  assert.deepEqual(sample.rectangles, [
    { x: 375, y: 138, w: 66, h: 52, method: "read" },
    { x: 377, y: 208, w: 70, h: 53, method: "draw" },
  ]);
  assert.deepEqual(sample.writes, [
    { width: 3, height: 1, clear: 1, solid: 1, soft: 1 },
  ]);
  assert.deepEqual(sample.visibleSources, [1, 1, 1]);
  assert.equal(sample.truncated, false);
  for (let x = 0; x < 515; x++) ctx.getImageData(x, 0, 10, 10);
  assert.equal(window.__sheetSample().truncated, true);
});

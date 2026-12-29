import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { compareLayers, observeProps } from "./prop-drag.mjs";
const home = [
  { id: 1, x: 10, y: 10 },
  { id: 2, x: 20, y: 20 },
  { id: 3, x: 30, y: 30 },
];
test("Compare the correct layer after selection changes its paint order", () => {
  assert.deepEqual(
    compareLayers(home, [home[1], home[2], { ...home[0], x: 13, y: 14 }], 1),
    { moved: 5, neighbors: 0 },
  );
});
test("Reject a global pan as independent movement", () => {
  assert.deepEqual(
    compareLayers(
      home,
      home.map((p) => ({ ...p, x: p.x + 25 })),
      2,
    ),
    { moved: 25, neighbors: 25 },
  );
});
test("Incomplete, repeated and non-finite layer positions are inconclusive", () => {
  for (const b of [
    home.slice(0, 2),
    [...home.slice(0, 2), home[0]],
    [...home.slice(0, 2), { ...home[2], x: Infinity }],
    [...home.slice(0, 2), { id: 4, x: 4, y: 4 }],
  ]) {
    assert.equal(compareLayers(home, b, 1), null);
  }
  assert.equal(compareLayers(home, home, 7), null);
});

test("Count translucent fragments, ignore empty layers and report scaled CSS positions", () => {
  const canvas = {
    width: 800,
    height: 600,
    clientWidth: 400,
    clientHeight: 300,
    clientLeft: 1,
    clientTop: 2,
  };
  class Image {
    width = 2;
    height = 2;
    constructor(alpha) {
      this.alpha = alpha;
    }
    getContext() {
      return {
        getImageData: () => ({
          data: this.alpha.flatMap((a) => [20, 40, 60, a]),
        }),
      };
    }
  }
  class Context {
    canvas = canvas;
    drawImage() {}
    getTransform() {
      return { transformPoint: ({ x, y }) => ({ x: x + 8, y: y + 4 }) };
    }
  }
  const window = {};
  runInNewContext("(" + observeProps.toString() + ")('#scene')", {
    CanvasRenderingContext2D: Context,
    HTMLCanvasElement: Image,
    document: { querySelector: () => canvas },
    window,
  });
  const ctx = new Context();
  const fragment = new Image([102, 102, 102, 102]);
  ctx.drawImage(fragment, 10, 14);
  ctx.drawImage(new Image([0, 0, 0, 0]), 0, 0);
  const positions = window.__propMap(true);
  assert.equal(positions.length, 1);
  const [p] = positions;
  assert.deepEqual(
    [p.solid, p.visible, p.clear, p.x, p.y],
    [0, 4, 0, 10.5, 11.5],
  );
  assert.equal(window.__propMap().length, 0);
  ctx.drawImage(fragment, 20, 30);
  assert.equal(window.__propMap()[0].id, p.id);
});

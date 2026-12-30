import test from "node:test";
import assert from "node:assert/strict";
import {
  landmarks,
  coverage,
  itemCoverage,
  terrainCoverage,
} from "./forest-reference.mjs";
test("Count each visible pose once even if read every frame", () => {
  const boxes = landmarks.flatMap(([, , points]) =>
    points.map(([x, y]) => ({ x: x - 42, y: y - 20, w: 58, h: 42 })),
  );
  assert.equal(boxes.length, 54);
  const summary = coverage([...boxes, ...boxes]);
  assert.equal(summary.single, 54);
  assert.equal(summary.multi, 0);
  assert.deepEqual(
    summary.grouped.map((r) => r.visible),
    [7, 7, 8, 6, 5, 5, 5, 5, 6],
  );
  assert.equal(
    summary.grouped.reduce((n, q) => n + q.label, 0),
    60,
  );
});
test("A sheet, a read spanning a whole row and a source rectangle have distinct meanings", () => {
  const summary = coverage([
    { x: 0, y: 0, w: 1536, h: 1024 },
    { x: 365, y: 208, w: 525, h: 50 },
    { x: 375, y: 206, w: 55, h: 50 },
    { x: -6, y: 20, w: 1, h: 1 },
    { x: NaN, y: 0, w: 60, h: 20 },
  ]);
  assert.equal(summary.single, 1);
  assert.equal(summary.multi, 1);
  assert.equal(summary.offSheet, 2);
  assert.equal(summary.grouped.find((row) => row.name === "Walk").single, 1);
});

import fs from "node:fs";
import { referenceRegions, startingRegion } from "../src/image-regions.js";

test("Each point is inside its named row. Selected views never crop beyond the source.", () => {
  const prompts = JSON.parse(fs.readFileSync("prompts/index.json", "utf8"));
  let seenPanels = 0,
    seenForest = 0;
  for (const prompt of prompts.filter((p) => p.asset?.endsWith(".png"))) {
    const original = fs.readFileSync("public/" + prompt.asset);
    const width = original.readUInt32BE(16),
      height = original.readUInt32BE(20);
    const areas = referenceRegions(prompt, width, height);
    for (const { name, x, y, w, h, marks } of areas) {
      assert(
        x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height,
        name,
      );
      for (const [a, b] of marks ?? [])
        assert(x <= a && a < x + w && y <= b && b < y + h, name);
    }
    if (prompt.asset === "assets/015/forest.png") {
      seenForest++;
      assert.equal(
        areas.filter((a) => a.printed).flatMap((a) => a.marks).length,
        54,
      );
      const selected = startingRegion(prompt.id);
      if (selected)
        assert(
          areas.some((a) => a.name === selected),
          prompt.id,
        );
    }
    if (prompt.panel) {
      seenPanels++;
      const [row, col] = prompt.panel;
      assert.equal(areas[0].x, (col - 1) * 362);
      assert.equal(areas[0].y, (row - 1) * 362);
      assert.equal(areas[0].w, 362);
      assert.equal(areas[0].h, 362);
    }
  }
  assert(seenForest >= 25);
  assert(seenPanels >= 30);
});

test("Unknown layouts fall back to the whole image", () => {
  assert.deepEqual(referenceRegions({ id: "000", panel: [1, 7] }, 640, 480), [
    { name: "Full sheet", x: 0, y: 0, w: 640, h: 480 },
  ]);
  assert.equal(
    referenceRegions({ id: "063", asset: "assets/015/forest.png" }, 320, 240)
      .length,
    1,
  );
});

import { itemLandmarks } from "../src/forest-items.js";
import { terrainLandmarks } from "../src/forest-terrain.js";
import { PNG } from "pngjs";
test("Named markers select colored pixels on the supplied artwork", () => {
  const { data, width, height } = PNG.sync.read(
    fs.readFileSync("public/assets/015/forest.png"),
  );
  const regions = referenceRegions(
    { id: "338", asset: "assets/015/forest.png" },
    width,
    height,
  );
  const all = Object.values(itemLandmarks).flat();
  assert.equal(new Set(all.map(([name]) => name)).size, 21);
  for (const [name, list] of Object.entries(itemLandmarks)) {
    const area = regions.find((r) => r.name === name);
    assert.deepEqual(
      area.names,
      list.map(([title]) => title),
    );
    assert.deepEqual(
      area.marks,
      list.map(([, x, y]) => [x, y]),
    );
    for (const [title, x, y] of list) {
      const start = (x + y * width) * 4;
      const [r, g, b, a] = data.subarray(start, start + 4);
      // The source itself has slight translucency, even inside solid shapes.
      assert(a >= 240, title);
      if (name === "Breakables") assert(r > b + 60, title);
      if (name === "Blue slashes") assert(b > 219 && g > 200, title);
      assert(Math.max(r, g, b) > 110, title);
    }
  }
});

test("Item reads use half-open source bounds, reject mixed crops, and count each item once", () => {
  const crystal = { x: 1045, y: 723, w: 65, h: 12 };
  const got = itemCoverage([
    crystal,
    crystal,
    { x: 1045, y: 723, w: 66, h: 12 }, // also contains Heart
    { x: 927, y: 568, w: 597, h: 76 }, // all breakables in one read
    { x: 957, y: 612, w: 20, h: 20 },
    { x: 1082, y: 580, w: 37, h: 49 },
    { x: 40, y: 527, w: 923, h: 104 }, // crate and multiple hero poses
    { x: 1480, y: 610, w: 80, h: 10 }, // outside the sheet
  ]);
  assert.deepEqual(got, {
    Breakables: ["Crate", "Wood fragments"],
    Collectibles: ["Crystal"],
    "Blue slashes": [],
  });
  assert.deepEqual(
    itemCoverage([{ x: 0, y: 0, w: 1536, h: 1024 }]).Breakables,
    [],
  );
});

test("Terrain markers select visible points inside their matching source rows", () => {
  const { data, width, height } = PNG.sync.read(
    fs.readFileSync("public/assets/015/forest.png"),
  );
  const areas = referenceRegions(
    { id: "342", asset: "assets/015/forest.png" },
    width,
    height,
  );
  for (const [name, entries] of Object.entries(terrainLandmarks)) {
    const area = areas.find((a) => a.name === name);
    assert.deepEqual(
      area.names,
      entries.map(([label]) => label),
    );
    assert.deepEqual(
      area.marks,
      entries.map(([, x, y]) => [x, y]),
    );
    for (const [label, x, y] of entries) {
      assert(
        x >= area.x &&
          x < area.x + area.w &&
          y >= area.y &&
          y < area.y + area.h,
        label,
      );
      const i = 4 * (y * width + x);
      assert(
        data[i + 3] >= 240 && Math.max(...data.subarray(i, i + 3)) > 110,
        label,
      );
    }
  }
});

test("Terrain coverage counts distinct isolated reads and rejects mixed rectangles", () => {
  const first = { x: 940, y: 130, w: 45, h: 40 };
  const mixed = { x: 940, y: 130, w: 130, h: 40 };
  const props = { x: 928, y: 568, w: 596, h: 76 };
  assert.deepEqual(
    terrainCoverage([
      first,
      first,
      mixed,
      props,
      { x: 0, y: 0, w: 1536, h: 1024 },
    ]),
    { "Blocks and falls": ["Earth block"], Ledges: [] },
  );
});

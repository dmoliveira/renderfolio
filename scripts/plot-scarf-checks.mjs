// Turn the Run 1 replay data into a static, reproducible inspection aid.
// The three swatches show the actual sampled values, never the input picker.
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { poses, sampleNames } from "./scarf-points.mjs";

const names = ["Luna", "Terra", "Sol", "Astra"];
const ids = names.map((m) => "341/" + m.toLowerCase() + "/01");
const rows = new Map();
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const { id, scarves } = JSON.parse(line);
  if (!ids.includes(id)) continue;
  assert(!rows.has(id) && scarves?.length === 28, id);
  for (const [i, rec] of scarves.entries()) {
    assert.equal(rec.label, poses[i % 14].name);
    assert.equal(rec.color, i < 14 ? "#7b31dc" : "#24dd85");
    if (rec.metrics) {
      assert.equal(rec.metrics.name, rec.label);
      assert.deepEqual(
        rec.metrics.points.map((p) => p.key),
        sampleNames,
      );
    }
  }
  rows.set(id, scarves);
}
assert.equal(rows.size, 4, "Supply the four scarf results");
const svg = [];
const draw = (s) => svg.push(s);
const stable = "#72e2bd",
  changed = "#ffb464",
  missing = "#ff8194",
  translucent = "#95caff",
  unknown = "#485269",
  ink = "#f5f7ff",
  muted = "#b6c1d7";
const label = (
  x,
  y,
  t,
  size = 15,
  color = ink,
  weight = 500,
  anchor = "start",
) =>
  draw(
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${t}</text>`,
  );
const box = (x, y, w, h, fill, r = 3) =>
  draw(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`,
  );
const rgb = (arr) => {
  if (!arr) return unknown;
  assert(
    arr.length === 3 &&
      arr.every((v) => Number.isInteger(v) && v >= 0 && v < 256),
  );
  return "rgb(" + arr.join(",") + ")";
};
const col = (i) => 172 + i * 65 + (i >= 8 ? 22 : 0);
const key = (a, b) => {
  if (a?.originalAlpha === 0 || b?.originalAlpha === 0) return missing;
  if ([a, b].some((p) => p?.originalAlpha > 0 && p.originalAlpha < 240))
    return translucent;
  if (!a?.observed || !b?.observed) return unknown;
  return [a, b].every((p) => p.visible && p.shift <= 3 && !p.alphaShift)
    ? stable
    : changed;
};
draw(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1136 538" width="1136" height="538" role="img" aria-labelledby="title desc" font-family="Inter,system-ui,sans-serif">',
);
draw(
  '<title id="title">Scarf colors and protected details across fourteen poses</title>',
);
draw(
  '<desc id="desc">Each cell shows the original scarf and the two observed results. Four bars below indicate the sampled light fur, blue fur, highlight and face. A red bar means a transparent pixel in the extracted original. A blue bar means a partially transparent pixel in the extracted original. See the report table for counts.</desc>',
);
box(0, 0, 1136, 538, "#0c1321", 16);
label(32, 44, "Scarf Variants", 26, ink, 700);
label(
  32,
  73,
  "Each pose shows one scarf pixel in the original, violet and green versions.",
  17,
  muted,
);
label(1100, 43, "341   /   RUN 1", 14, stable, 700, "end");
label(32, 121, "MODEL", 13, muted, 700);
for (const [i, pose] of poses.entries())
  label(
    col(i) + 28,
    121,
    pose.name,
    13,
    i < 8 ? "#93cdfc" : "#f1c5f8",
    650,
    "middle",
  );
for (const [m, id] of ids.entries()) {
  const row = rows.get(id);
  const y = 133 + 74 * m;
  box(22, y, 1092, 66, m % 2 ? "#172338" : "#141f31", 9);
  label(39, y + 38, names[m], 20, ink, 680);
  for (let i = 0; i < 14; i++) {
    const a = row[i].metrics?.points,
      b = row[14 + i].metrics?.points;
    const x = col(i);
    draw("<g><title>" + names[m] + " · " + poses[i].name + "</title>");
    const s = [
      a?.[0].inputRGB,
      a?.[0].visible ? a[0].resultRGB : null,
      b?.[0].visible ? b[0].resultRGB : null,
    ];
    for (const [j, value] of s.entries())
      box(x + j * 19, y + 11, 17, 28, rgb(value));
    for (let j = 1; j <= 4; j++)
      box(x + 14 * (j - 1), y + 46, 12, 8, key(a?.[j], b?.[j]), 2);
    draw("</g>");
  }
}
label(32, 460, "Four bars per pose, from left to right", 16, ink, 660);
label(
  373,
  460,
  "Light fur   /   Blue fur   /   Highlight   /   Face",
  16,
  muted,
);
for (const [x, c, text] of [
  [33, stable, "Stable in both colors"],
  [252, changed, "Color or alpha changed"],
  [496, missing, "Missing in cutout"],
  [705, translucent, "Translucent in cutout"],
  [953, unknown, "Not measured"],
]) {
  box(x, 488, 14, 12, c);
  label(x + 24, 500, text, 15, muted);
}
draw("</svg>");
console.log(svg.join("\n"));

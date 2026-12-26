// The committed images are canonical. Regenerate into a scratch directory to
// compare with your own renderer without changing the benchmark.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const out = process.argv[2] || ".private/diagrams";
const ink = "#24354e",
  blue = "#2371d8",
  red = "#dd5046",
  green = "#11856c",
  paper = "#fcfaf4",
  gold = "#f9cd71";
const line = (x1, y1, x2, y2, color = ink, w = 3, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const rect = (x, y, w, h, f = "none", s = ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
const label = (x, y, t, size = 26, color = ink) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
const dot = (x, y, r, f = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const poly = (pts, f, s = ink) =>
  `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="${f}" stroke="${s}" stroke-width="3"/>`;
const drawings = new Map();
function add(id, caption, shapes) {
  drawings.set(
    id,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="640" viewBox="0 0 1024 640" style="font-family:Arial,sans-serif;font-weight:600">${rect(0, 0, 1024, 640, paper, paper)}${label(512, 54, caption, 32)}${line(36, 104, 988, 104, ink, 1)}${shapes}</svg>`,
  );
}
function grid(x, y, s, rows, paint) {
  return rows
    .map((row, j) =>
      [...row]
        .map(
          (v, i) =>
            rect(x + s * i, y + s * j, s, s, "white") +
            paint(v, x + s * (i + 0.5), y + s * (j + 0.5), s),
        )
        .join(""),
    )
    .join("");
}
const net = (x, y, order) =>
  [
    [-1, 0],
    [0, 0],
    [1, 0],
    [2, 0],
    [0, -1],
    [0, 1],
  ]
    .map(
      ([a, b], i) =>
        rect(x + a * 60 - 30, y + b * 60 - 30, 60, 60, "white") +
        label(x + a * 60, y + b * 60, order[i]),
    )
    .join("");
add(
  774,
  "Folding test",
  poly(
    [
      [435, 192],
      [566, 192],
      [566, 300],
      [435, 300],
    ],
    "#ffe2b3",
  ) +
    poly(
      [
        [435, 192],
        [480, 148],
        [611, 148],
        [566, 192],
      ],
      "#fff4df",
    ) +
    poly(
      [
        [566, 192],
        [611, 148],
        [611, 256],
        [566, 300],
      ],
      gold,
    ) +
    label(500, 247, "F") +
    label(521, 170, "T") +
    label(588, 226, "R") +
    ["RFLKTB", "LFRKTB", "LFRKBT"]
      .map(
        (o, i) =>
          net(136 + 342 * i, 448, o) +
          label(165 + 342 * i, 586, String.fromCharCode(i + 65)),
      )
      .join(""),
);
function silhouette(x, heights, title, axis) {
  const rows = [3, 2, 1].map((l) =>
    heights.map((n) => (n >= l ? "1" : "0")).join(""),
  );
  return (
    label(x + 144, 165, title) +
    grid(x, 223, 96, rows, (v, a, b, s) =>
      v === "1" ? rect(a - s / 2, b - s / 2, s, s, blue) : "",
    ) +
    label(x + 144, 559, axis, 22)
  );
}
add(
  775,
  "Stack projections",
  silhouette(106, [3, 1, 2], "Front", "Left to right") +
    silhouette(630, [2, 3, 1], "Right", "Front to back"),
);
add(
  776,
  "Overhead light",
  grid(388, 131, 62, ["..x.", ".xx.", ".x..", ".xxx"], (v, x, y, s) =>
    v === "x" ? rect(x - s / 2, y - s / 2, s, s, ink) : "",
  ) +
    [
      ["..2.", ".31.", ".1..", "111."],
      ["..3.", ".21.", ".2..", ".113"],
      ["..2.", ".11.", "..1.", ".322"],
    ]
      .map(
        (r, i) =>
          label(180 + 330 * i, 405, "ABC"[i]) +
          grid(92 + 330 * i, 436, 44, r, (v, x, y) =>
            label(x, y, v === "." ? "·" : v),
          ),
      )
      .join(""),
);
const places = {
  Gate: [96, 333],
  Hill: [351, 176],
  Park: [327, 505],
  Mill: [648, 492],
  Cafe: [641, 186],
  Dock: [936, 326],
};
const edges = [
  ["Gate", "Hill", 35],
  ["Gate", "Park", 60],
  ["Hill", "Cafe", 20, true],
  ["Park", "Hill", 30],
  ["Park", "Mill", 40],
  ["Hill", "Mill", 55],
  ["Cafe", "Dock", 20],
  ["Mill", "Dock", 45],
  ["Mill", "Cafe", 31],
];
add(
  778,
  "Footpaths  ·  meters",
  edges
    .map(([a, b, d, steps]) => {
      const [x, y] = places[a],
        [u, v] = places[b],
        mx = (x + u) / 2,
        my = (y + v) / 2;
      return (
        `<path d="M ${x} ${y} Q ${mx + 8} ${my - 20} ${u} ${v}" fill="none" stroke="${steps ? red : green}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${steps ? "8 8" : "1500"}"/>` +
        rect(mx - 25, my - 28, 55, 36, paper, paper) +
        label(mx, my - 10, d, 22, steps ? red : ink)
      );
    })
    .join("") +
    Object.entries(places)
      .map(
        ([t, [x, y]]) => dot(x, y, 11) + label(x, y + (y > 400 ? 38 : -38), t),
      )
      .join("") +
    label(512, 598, "Dashed red = stairs", 22, red),
);
add(
  779,
  "Sliding disks",
  [
    ["R..", "...", "..B"],
    [".R.", "..B", "..."],
    ["..R", ".B.", "..."],
  ]
    .map(
      (r, i) =>
        label(177 + 334 * i, 198, "Frame " + (i + 1)) +
        grid(45 + 334 * i, 250, 88, r, (v, x, y) =>
          v === "." ? "" : dot(x, y, 31, v === "R" ? red : blue),
        ),
    )
    .join(""),
);
const shapes = (type, x, y) =>
  type === 0
    ? dot(x, y, 14, blue)
    : type === 1
      ? poly(
          [
            [x, y - 16],
            [x + 15, y + 12],
            [x - 15, y + 12],
          ],
          green,
          green,
        )
      : rect(x - 13, y - 13, 26, 26, red, red);
add(
  780,
  "Complete the pattern",
  grid(284, 142, 152, ["012", "120", "20?"], (v, x, y) =>
    v === "?"
      ? label(x, y, "?", 46)
      : Array.from({ length: Math.round((x - 360) / 152) + 1 }, (_, i) =>
          shapes(+v, x + 40 * (i - (x - 360) / 304), y),
        ).join(""),
  ),
);
const postColors = [red, green, blue];
add(
  781,
  "Plan and view",
  label(255, 162, "Plan from above") +
    rect(78, 219, 354, 300, "white") +
    [
      [170, 318],
      [260, 280],
      [340, 344],
    ]
      .map(([x, y], i) => dot(x, y, 18, postColors[i]))
      .join("") +
    label(255, 559, "A") +
    label(467, 368, "B") +
    label(255, 192, "C") +
    label(746, 162, "Camera view") +
    rect(526, 219, 440, 300, "#dceaf0") +
    rect(526, 394, 440, 125, "#e4dcc8") +
    [
      [612, 318, 435],
      [751, 332, 421],
      [882, 297, 456],
    ]
      .map(([x, a, b], i) =>
        rect(x - 15, a, 30, b - a, postColors[i], postColors[i]),
      )
      .join(""),
);
add(
  782,
  "One straight length",
  rect(92, 250, 840, 112, "#dfeaf7") +
    [92, 302, 617, 932]
      .map((x) => line(x, 226, x, 413) + line(x, 435, x, 465))
      .join("") +
    line(92, 450, 932, 450) +
    label(197, 307, "4 cm") +
    label(460, 307, "6 cm") +
    label(774, 307, "6 cm") +
    label(512, 503, "18 cm"),
);
const pathShape = (x, flipped) => {
  const p = [
    [0, 0],
    [3, 0],
    [3, 1],
    [1, 1],
    [1, 4],
    [0, 4],
  ].map(([a, b]) => [x + 58 * (flipped ? 4 - a : a + 1), 245 + 58 * b]);
  return (
    grid(x, 187, 58, Array(6).fill("....."), () => "") +
    poly(p, "#f4dec1") +
    p
      .slice(0, 3)
      .map(([u, v], i) => dot(u, v, 10, postColors[i]))
      .join("")
  );
};
add(
  783,
  "Orientation",
  pathShape(96, false) +
    pathShape(634, true) +
    label(242, 582, "Original") +
    label(778, 582, "Candidate"),
);
add(
  787,
  "Quarterly visits",
  Array.from(
    { length: 6 },
    (_, i) =>
      line(190, 520 - 70 * i, 900, 520 - 70 * i, "#c3c8ca", 2) +
      label(136, 520 - 70 * i, 90 + i * 2),
  ).join("") +
    rect(304, 380, 132, 140, blue, blue) +
    rect(605, 240, 132, 280, green, green) +
    label(370, 560, "A") +
    label(671, 560, "B"),
);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 640 },
  });
  for (const [id, svg] of drawings) {
    const dir = path.join(out, String(id));
    fs.mkdirSync(dir, { recursive: true });
    await page.setContent("<style>*{margin:0}</style>" + svg);
    await page.screenshot({ path: path.join(dir, "input.png") });
  }
} finally {
  await browser.close();
}

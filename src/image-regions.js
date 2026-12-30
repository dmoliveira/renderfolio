import { itemLandmarks } from "./forest-items.js";
import { terrainLandmarks } from "./forest-terrain.js";
import { landmarks } from "./forest-poses.js";

/** @typedef {{name:string,x:number,y:number,w:number,h:number,marks?:[number,number][],printed?:number,names?:string[]}} Region */
const forestRows = [
  [367, 129, 530, 65],
  [367, 197, 530, 66],
  [170, 275, 730, 67],
  [187, 345, 627, 82],
  [209, 434, 605, 65],
  [196, 505, 618, 56],
  [202, 567, 594, 59],
  [194, 632, 672, 60],
  [171, 698, 722, 73],
];
const sections = [
  ["Portrait", 16, 42, 286, 230],
  ["Platforms", 927, 125, 595, 158],
  ["Blocks and falls", 927, 125, 595, 78],
  ["Ledges", 927, 203, 430, 39],
  ["Forest", 926, 289, 599, 225],
  ["Breakables", 928, 568, 596, 76],
  ["Collectibles", 929, 689, 593, 67],
  ["Effects", 20, 822, 542, 167],
  ["Blue slashes", 22, 829, 391, 85],
  ["Interface", 591, 822, 313, 173],
];

/** @param {{id:string,asset?:string,panel?:[number,number]}} prompt
 * @param {number} width @param {number} height @returns {Region[]} */
export function referenceRegions(prompt, width, height) {
  const all = { name: "Full sheet", x: 0, y: 0, w: width, h: height };
  if (prompt.panel && width % 4 === 0 && height % 3 === 0) {
    const [row, col] = prompt.panel,
      w = width / 4,
      h = height / 3;
    if (row >= 1 && row <= 3 && col >= 1 && col <= 4)
      return [
        {
          name: "Row " + row + " · Column " + col,
          x: (col - 1) * w,
          y: (row - 1) * h,
          w,
          h,
        },
        all,
      ];
  }
  if (
    prompt.asset !== "assets/015/forest.png" ||
    width !== 1536 ||
    height !== 1024
  )
    return [all];
  /** @type {Region[]} */
  const crops = landmarks.map(([name, printed, marks], i) => {
    const [x, y, w, h] = forestRows[i];
    return { name, printed, marks, x, y, w, h };
  });
  for (const [name, x, y, w, h] of sections) {
    const items = itemLandmarks[String(name)] ?? terrainLandmarks[String(name)];
    crops.push({
      ...(items
        ? {
            names: items.map(([label]) => label),
            marks: items.map(
              ([, a, b]) => /** @type {[number, number]} */ ([a, b]),
            ),
          }
        : {}),
      name: String(name),
      x: Number(x),
      y: Number(y),
      w: Number(w),
      h: Number(h),
    });
  }
  return [all, ...crops];
}

/** @param {string} id */
export function startingRegion(id) {
  return {
    "063": "Walk",
    115: "Run",
    116: "Forest",
    117: "Forest",
    334: "Idle",
    335: "Walk",
    336: "Effects",
    338: "Breakables",
    339: "Walk",
    340: "Collectibles",
    341: "Idle",
    342: "Platforms",
    343: "Idle",
    344: "Walk",
    345: "Walk",
    346: "Attack 1",
    347: "Idle",
    348: "Walk",
    349: "Run",
    350: "Portrait",
    351: "Walk",
    352: "Forest",
    353: "Forest",
  }[id];
}

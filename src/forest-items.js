// Review-only landmarks on the original sheet. Each is a visible pixel on
// one object or cluster. A point is not a crop boundary or an animation pivot.
/** @type {Record<string, [string, number, number][]>} */
export const itemLandmarks = {
  Breakables: [
    ["Crate", 957, 612],
    ["Damaged crate", 1024, 611],
    ["Wood fragments", 1090, 589],
    ["Barrel", 1188, 602],
    ["Damaged barrel", 1257, 606],
    ["Barrel fragments", 1305, 606],
    ["Pot", 1385, 610],
    ["Damaged pot", 1448, 616],
    ["Pot fragments", 1503, 620],
  ],
  Collectibles: [
    ["Coin", 979, 726],
    ["Crystal", 1045, 723],
    ["Heart", 1110, 725],
    ["Potion", 1177, 733],
    ["Food", 1249, 724],
    ["Key", 1316, 705],
    ["Closed chest", 1382, 718],
    ["Open chest", 1469, 722],
  ],
  "Blue slashes": [
    ["Slash 1", 110, 865],
    ["Slash 2", 207, 876],
    ["Slash 3", 294, 875],
    ["Slash 4", 384, 876],
  ],
};

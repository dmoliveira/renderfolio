// Pixel landmarks marked on the original Vesper sheet before reviewing runs.
// Each point is inside a single visible hero pose. Labels in the illustration
// describe proposed frame counts, which need not equal the visible counts.
// This reference is for independent review. It is never sent to the models.
/** @type {Array<[string,number,[number,number][]]>} */
export const landmarks = [
  [
    "Idle",
    8,
    [
      [422, 164],
      [497, 164],
      [570, 164],
      [645, 164],
      [720, 164],
      [795, 164],
      [868, 164],
    ],
  ],
  [
    "Walk",
    8,
    [
      [421, 229],
      [495, 229],
      [570, 229],
      [645, 229],
      [720, 229],
      [795, 229],
      [869, 229],
    ],
  ],
  [
    "Run",
    8,
    [
      [235, 307],
      [331, 307],
      [420, 303],
      [510, 300],
      [602, 301],
      [694, 301],
      [782, 306],
      [868, 307],
    ],
  ],
  [
    "Jump",
    6,
    [
      [245, 398],
      [364, 380],
      [478, 367],
      [578, 367],
      [684, 386],
      [790, 403],
    ],
  ],
  [
    "Fall",
    4,
    [
      [260, 460],
      [382, 472],
      [514, 476],
      [647, 476],
      [785, 476],
    ],
  ],
  [
    "Land",
    4,
    [
      [254, 539],
      [390, 531],
      [519, 542],
      [653, 548],
      [788, 548],
    ],
  ],
  [
    "Attack 1",
    6,
    [
      [255, 598],
      [380, 598],
      [487, 596],
      [632, 596],
      [761, 598],
    ],
  ],
  [
    "Attack 2",
    8,
    [
      [258, 666],
      [386, 668],
      [509, 665],
      [641, 668],
      [796, 664],
    ],
  ],
  [
    "Special",
    8,
    [
      [242, 732],
      [355, 734],
      [483, 736],
      [600, 741],
      [725, 740],
      [854, 738],
    ],
  ],
];

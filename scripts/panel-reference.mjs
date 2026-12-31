// Source panels are indexed from the top-left; dimensions are in source pixels.
export const panelPositions = Object.freeze({329: [0, 0], 354: [2, 2], 355: [0, 1], 356: [0, 0], 357: [1, 0], 358: [3, 0], 359: [3, 2], 360: [1, 1], 361: [2, 0], 362: [3, 0], 363: [1, 1], 364: [3, 0], 365: [1, 1], 366: [1, 0], 367: [0, 1], 368: [2, 2], 369: [1, 2], 370: [3, 2], 371: [0, 2], 372: [2, 1], 373: [3, 1]});
export function sourcePanel(id, width, height) {
  const position = panelPositions[id];
  if (!position || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width % 4 || height % 3) throw new Error('Unknown prompt or incompatible sheet dimensions');
  return {x: position[0] * width / 4, y: position[1] * height / 3, w: width / 4, h: height / 3};
}
export function intersectionArea(a, b) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
}

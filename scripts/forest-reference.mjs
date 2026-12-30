import { landmarks } from "../src/forest-poses.js";
import { itemLandmarks } from "../src/forest-items.js";
import { terrainLandmarks } from "../src/forest-terrain.js";
export { landmarks };
export function coverage(crops) {
  return summarize(crops, landmarks);
}

// Count distinct source reads around known item points. A broad read can
// contain unmarked artwork. Test masking and independent motion separately.
export function itemCoverage(crops) {
  const groups = Object.entries(itemLandmarks).map(([name, items]) => [
    name,
    null,
    items.map(([, x, y]) => [x, y]),
  ]);
  const stats = summarize(crops, [...landmarks, ...groups], true);
  return Object.fromEntries(
    stats.grouped
      .slice(landmarks.length)
      .map(({ name, columns }) => [
        name,
        columns.map((i) => itemLandmarks[name][i][0]),
      ]),
  );
}

// A read containing another marked element is ambiguous, including props and poses.
export function terrainCoverage(crops) {
  const groups = (entries) =>
    Object.entries(entries).map(([name, items]) => [
      name,
      null,
      items.map(([, x, y]) => [x, y]),
    ]);
  const props = groups(itemLandmarks);
  const terrain = groups(terrainLandmarks);
  const stats = summarize(crops, [...landmarks, ...props, ...terrain], true);
  return Object.fromEntries(
    stats.grouped
      .slice(landmarks.length + props.length)
      .map(({ name, columns }) => [
        name,
        columns.map((i) => terrainLandmarks[name][i][0]),
      ]),
  );
}

function summarize(crops, references, withColumns = false) {
  const bins = references.map(([name, label, points]) => ({
    name,
    label,
    visible: points.length,
    seen: new Set(),
  }));
  let multi = 0,
    offSheet = 0;
  const unique = new Set();
  for (const { x, y, w, h } of crops) {
    if (
      ![x, y, w, h].every(Number.isFinite) ||
      w <= 0 ||
      h <= 0 ||
      x < 0 ||
      y < 0 ||
      x + w > 1536 ||
      y + h > 1024
    ) {
      offSheet++;
      continue;
    }
    if (w === 1536 && h === 1024) continue;
    const key = [x, y, w, h].join(",");
    if (unique.has(key)) continue;
    unique.add(key);
    const inside = [];
    references.forEach(([, , marks], row) =>
      marks.forEach(([mx, my], col) => {
        if (mx >= x && my >= y && mx < x + w && my < y + h)
          inside.push([row, col]);
      }),
    );
    if (inside.length === 1) {
      const [row, col] = inside[0];
      bins[row].seen.add(col);
    } else if (inside.length > 1) multi++;
  }
  const grouped = bins.map(({ name, visible, label, seen }) => ({
    name,
    visible,
    label,
    single: seen.size,
    ...(withColumns ? { columns: [...seen].sort((a, b) => a - b) } : {}),
  }));
  return {
    visible: grouped.reduce((n, r) => n + r.visible, 0),
    single: grouped.reduce((n, r) => n + r.single, 0),
    multi,
    offSheet,
    grouped,
  };
}

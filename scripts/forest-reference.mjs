import { landmarks } from "../src/forest-poses.js";
export { landmarks };
export function coverage(crops) {
  const bins = landmarks.map(([name, label, points]) => ({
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
    landmarks.forEach(([, , marks], row) =>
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
  }));
  return {
    visible: grouped.reduce((n, r) => n + r.visible, 0),
    single: grouped.reduce((n, r) => n + r.single, 0),
    multi,
    offSheet,
    grouped,
  };
}

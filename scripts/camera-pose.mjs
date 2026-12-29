// World-space positions and quaternions captured from the displayed Three.js camera.
export function difference(a, b) {
  const valid = (values, count) =>
    Array.isArray(values) &&
    values.length === count &&
    values.every(Number.isFinite);
  for (const value of [a, b]) {
    if (
      !valid(value?.position, 3) ||
      !valid(value.rotation, 4) ||
      Math.abs(Math.hypot(...value.rotation) - 1) > 0.001
    )
      return null;
  }
  // q and -q describe the same orientation.
  const dot =
    a.rotation.reduce((s, x, i) => s + x * b.rotation[i], 0) /
    (Math.hypot(...a.rotation) * Math.hypot(...b.rotation));
  return {
    distance: Math.hypot(...a.position.map((x, i) => x - b.position[i])),
    radians: 2 * Math.acos(Math.min(1, Math.abs(dot))),
  };
}

export function assess({ opening, still, moved, home }) {
  const drift = difference(opening, still);
  const travel = difference(still, moved);
  const offset = difference(opening, home);
  const stable = drift && drift.distance < 0.1 && drift.radians < 0.05;
  const motion =
    stable &&
    travel &&
    (travel.distance > Math.max(0.1, drift.distance * 3) ||
      travel.radians > Math.max(0.05, drift.radians * 3));
  const returned =
    motion &&
    offset &&
    offset.distance <= Math.min(1, Math.max(0.1, travel.distance * 0.1)) &&
    offset.radians <= 0.05 &&
    (travel.distance <= 0.1 || offset.distance < travel.distance * 0.35) &&
    (travel.radians <= 0.05 || offset.radians < travel.radians * 0.35);
  return {
    drift,
    travel,
    offset,
    movement: motion ? "passed" : "inconclusive",
    home: returned ? "passed" : "inconclusive",
  };
}

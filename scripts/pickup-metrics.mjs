// Measure the two drawings on each side of the pickup in their own scene
// coordinates. Device pixel ratio, zoom and camera offsets cancel out.
// A marker near the gem is distinct from a marker near a painted part of
// the fox. The second measurement cannot identify a paw anatomically.
export function contactMetrics(before, after) {
  const point = (xy) =>
    Array.isArray(xy) && xy.length === 2 && xy.every(Number.isFinite);
  if (
    !point(before?.gem?.center) ||
    !(before.gem.alpha > 0) ||
    !(before.gem.width > 0) ||
    !after ||
    after.gem?.alpha > 0 ||
    !point(after.anchor)
  )
    return null;
  const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
  const crystal = before.gem.crystal;
  const ink =
    point(crystal?.center) && crystal.width > 0
      ? {
          ...crystal,
          gap: distance(crystal.center, after.anchor),
          normalized: distance(crystal.center, after.anchor) / crystal.width,
        }
      : null;
  return {
    ink,
    nearest: after.nearest ?? null,
    gap: distance(before.gem.center, after.anchor),
    diameter: before.gem.width,
    normalized: distance(before.gem.center, after.anchor) / before.gem.width,
    anchor: after.anchor,
    center: before.gem.center,
    paintedDistance: after.paintedDistance ?? null,
    priorAlpha: before.gem.alpha,
    priorTime: before.time,
    contactTime: after.time,
  };
}

// The submitted players cap their animation increment under load. Use the
// same cap on both runs when estimating speed from the displayed timeline.
export function speedEstimate(samples, cap) {
  if (
    !Array.isArray(samples) ||
    samples.length < 5 ||
    !Number.isFinite(cap) ||
    cap <= 0
  )
    return null;
  let elapsed = 0,
    progress = 0;
  for (let i = 1; i < samples.length; i++) {
    const dt = samples[i][0] - samples[i - 1][0],
      dp = samples[i][1] - samples[i - 1][1];
    if (!Number.isFinite(dt) || !Number.isFinite(dp) || dt <= 0 || dp < 0)
      return null;
    elapsed += Math.min(cap, dt);
    progress += dp;
  }
  return elapsed > 0 ? progress / elapsed : null;
}

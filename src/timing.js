// Older records may not include wall time; exclude known timing problems.
export function timingGap(run) {
  return run.wallSeconds == null
    ? null
    : Math.abs(run.wallSeconds - run.seconds);
}

export function comparableTiming(run) {
  const gap = timingGap(run);
  return (
    run.timingComparable !== false &&
    !run.wallClockAdjusted &&
    (gap == null || gap <= 5)
  );
}

// Potential overlap only. Launching a test in one run need not slow another.
// Anchor each documented window to the original recording, not just the date.
export function overlapPrompts(lookup, matched, records) {
  const end = (r) =>
    Date.parse(r.started) + Math.round(1000 * (r.wallSeconds ?? r.seconds));
  const windows = [];
  for (const { source, started, closed } of records) {
    const run = lookup.get(source);
    if (run?.started !== started) continue;
    const from = end(run);
    const until = Date.parse(closed);
    if (from < until) windows.push([from, until]);
  }
  const affected = new Set();
  for (const id of matched) {
    const run = lookup.get(id);
    if (!run) continue;
    const start = Date.parse(run.started),
      finish = end(run);
    if (finish > start && windows.some(([a, b]) => start < b && finish > a))
      affected.add(run.prompt);
  }
  return affected;
}

// Older records may not include wall time; only known gaps are excluded.
export function timingGap(run) {
  return run.wallSeconds == null ? null : Math.abs(run.wallSeconds - run.seconds);
}

export function comparableTiming(run) {
  const gap = timingGap(run);
  return !run.wallClockAdjusted && (gap == null || gap <= 5);
}

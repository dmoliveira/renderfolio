// Older records may not include wall time; only known gaps are excluded.
export function comparableTiming(run) {
  return (
    !run.wallClockAdjusted &&
    (run.wallSeconds == null || Math.abs(run.wallSeconds - run.seconds) <= 5)
  );
}

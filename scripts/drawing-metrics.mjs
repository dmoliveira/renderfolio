// Evidence from the rendered surface only. A weak signal is inconclusive.
const status = (ok) => (ok ? "passed" : "inconclusive");
const regions = ["left", "overlap", "right"];
const distance = (a, b) => {
  const rgb = (p) =>
    Array.isArray(p) &&
    p.length === 3 &&
    p.every((n) => Number.isFinite(n) && n >= 0 && n <= 255);
  return rgb(a) && rgb(b) ? Math.hypot(...a.map((x, i) => x - b[i])) : NaN;
};

export function vectorChecks(s) {
  const diff = (a, b, k) => distance(s[a]?.samples?.[k], s[b]?.samples?.[k]);
  const filled = (a, k) => diff("empty", a, k) > 25;
  const cleared = (a, k) => diff("empty", a, k) < 12;
  const full = (a) => regions.every((k) => filled(a, k));
  const same = (a, b) => regions.every((k) => diff(a, b, k) < 12);
  const layers = s.empty?.layers;
  const count = (a, n) =>
    Number.isSafeInteger(layers) && layers >= 0 && s[a]?.layers === layers + n;
  const both = count("two", 2) && full("two");
  const cut =
    both &&
    count("cut", 1) &&
    cleared("cut", "overlap") &&
    ((cleared("cut", "left") && filled("cut", "right")) ||
      (filled("cut", "left") && cleared("cut", "right")));
  const undo = cut && count("undo", 2) && full("undo") && same("two", "undo");
  const union = both && count("union", 1) && full("union");
  const point =
    union &&
    filled("before", "corner") &&
    cleared("point", "corner") &&
    full("point") &&
    same("before", "point") &&
    count("point", 1);
  return {
    "Two new layers cover both shapes and their overlap": status(both),
    "Subtract clears the overlap and keeps one outer region": status(cut),
    "Undo restores both layers and the intersection": status(undo),
    "Union retains both sides and leaves one combined layer": status(union),
    "Moving one corner clears its old area and keeps the interior":
      status(point),
    "Undo restores the edited corner": status(
      point &&
        count("restored", 1) &&
        same("before", "restored") &&
        diff("before", "restored", "corner") < 12,
    ),
  };
}

// RGB mean absolute difference on the same canvas crop at every step.
export function difference(a, b) {
  if (!a?.length || a.length !== b?.length || a.length % 4) return NaN;
  let total = 0;
  for (let i = 0; i < a.length; i++)
    if (i % 4 !== 3) total += Math.abs(a[i] - b[i]);
  return total / (a.length * 0.75);
}

export function physicsChecks(s) {
  const draw = difference(s.empty, s.shapes),
    motion = difference(s.rest, s.run);
  const drift = difference(s.paused, s.still),
    reset = difference(s.rest, s.reset),
    link = difference(s.shapes, s.rest),
    edit = difference(s.beforeEdit, s.edited),
    editDrift = difference(s.editingPause, s.beforeEdit),
    resetEdited = difference(s.rest, s.resetEdited),
    settled = difference(s.rest, s.settled),
    resetDrift = difference(s.resetEdited, s.settled);
  const moved = draw > 1 && motion > 1.5 && motion > 4 * drift;
  const paused = moved && drift < 0.35 && difference(s.rest, s.paused) > 1.5;
  const changed =
    paused &&
    edit > 1 &&
    editDrift < 0.35 &&
    difference(s.rest, s.beforeEdit) > 1.5;
  // Only call a persistent mismatch a failure after a successful simple reset.
  const stable = changed && reset < 0.35 && resetDrift < 0.35;
  const afterEdit =
    stable && resetEdited > 1 && settled > 1
      ? "failed"
      : status(stable && resetEdited < 0.35 && settled < 0.35);
  return {
    differences: {
      draw,
      link,
      motion,
      drift,
      reset,
      edit,
      editDrift,
      resetEdited,
      settled,
      resetDrift,
    },
    checks: {
      "Drawing changes the canvas": status(draw > 1),
      "Connecting the bodies changes the drawing": status(
        draw > 1 && link > 0.15,
      ),
      "Running moves the scene beyond background drift": status(moved),
      "Pausing holds the changed arrangement": status(paused),
      "Reset returns the visible scene to its starting arrangement": status(
        paused && reset < 0.35,
      ),
      "Adding a box while paused changes the drawing": status(changed),
      "Reset after a paused edit returns to the initial view": afterEdit,
    },
  };
}

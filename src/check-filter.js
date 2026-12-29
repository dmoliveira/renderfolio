// An issue is evidence about one tested behavior. It never changes playability.
// Matched mode selects whole prompts so every model keeps the same sample.
const options = [
  ["", "All outcomes"],
  ["checked", "Has checks"],
  ["review", "Needs review"],
  ["failed", "Failed checks"],
  ["inconclusive", "Inconclusive checks"],
  ["passed", "All passed"],
  ["missing", "No checks"],
];

/**
 * @param {import("./types").Run[]} runs
 * @param {string} requested
 * @param {boolean} matched
 */
export function filterChecks(runs, requested, matched) {
  const key = (/** @type {import("./types").Run} */ r) =>
    matched ? r.prompt : r.id;
  const scope = options.some(([s]) => s === requested) ? requested : "";
  const byGroup = new Map();
  for (const run of runs) {
    const id = key(run);
    let group = byGroup.get(id);
    if (!group) {
      group = {
        checked: false,
        failed: false,
        inconclusive: false,
        passed: true,
      };
      byGroup.set(id, group);
    }
    const checks = run.test?.checks ?? [];
    if (!checks.length) group.passed = false;
    else group.checked = true;
    for (const { status } of checks) {
      if (status === "failed") group.failed = true;
      if (status === "inconclusive") group.inconclusive = true;
      if (status !== "passed") group.passed = false;
    }
  }
  const counts = new Map(options.map(([value]) => [value, 0]));
  const selected = new Set();
  for (const [id, g] of byGroup) {
    const flags = ["", g.checked ? "checked" : "missing"];
    if (g.failed || g.inconclusive) flags.push("review");
    if (g.passed) flags.push("passed");
    if (g.failed) flags.push("failed");
    if (g.inconclusive) flags.push("inconclusive");
    for (const flag of flags) counts.set(flag, counts.get(flag) + 1);
    if (flags.includes(scope)) selected.add(id);
  }
  return {
    scope,
    rows: scope ? runs.filter((r) => selected.has(key(r))) : runs,
    total: byGroup.size,
    selected: selected.size,
    checked: counts.get("checked") ?? 0,
    review: counts.get("review") ?? 0,
    choices: options.map(([value, label]) => ({
      value,
      label,
      count: counts.get(value) ?? 0,
    })),
  };
}

// Reference calculations for two archived coding tasks. No submission code
// runs in Node. Each function produces bounded, deterministic test data.
import assert from "node:assert/strict";

const min = 60_000,
  day = 1440 * min;
const wallFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/New_York",
  calendar: "iso8601",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
function fieldsAt(ms) {
  const values = Object.fromEntries(
    wallFormat
      .formatToParts(ms)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, Number(p.value)]),
  );
  const { year, month, day, hour, minute } = values;
  return { year, month, day, hour, minute };
}
const key = ({ year, month, day, hour, minute }) =>
  Date.UTC(year, month - 1, day, hour, minute);

// Map each local minute back to every possible instant by enumeration. A
// repeated wall time has two candidates. A skipped one has none.
export function calendarCases() {
  const cases = [];
  const edgeMinutes = [0, 59, 60, 119, 120, 179, 180, 719, 720, 1439];
  for (const [date, season] of [
    ["2026-03-07", "spring"],
    ["2026-10-31", "fall"],
    ["2026-02-28", "rollover"],
    ["2026-04-30", "rollover"],
    ["2026-12-31", "rollover"],
  ]) {
    const first = Date.parse(date + "T00:00:00Z");
    const candidates = new Map();
    for (let t = first; t < first + 3 * day; t += min) {
      const local = key(fieldsAt(t));
      if (!candidates.has(local)) candidates.set(local, []);
      candidates.get(local).push(t);
    }
    const minutes =
      season === "rollover"
        ? edgeMinutes
        : Array.from({ length: 1440 }, (_, i) => i);
    for (const n of minutes) {
      const from = first + n * min,
        target = from + day;
      const source = candidates.get(from);
      assert.equal(source?.length, 1, "Start from a unique local minute");
      const matching = candidates.get(target) ?? [];
      assert(matching.length <= 2);
      let expected = matching[0],
        group = season;
      if (!matching.length) {
        group = "gap";
        // Measure the width of the missing interval on either side.
        let before = target - min,
          after = target + min;
        while (before >= first + day && !candidates.has(before)) before -= min;
        while (after < first + 2 * day && !candidates.has(after)) after += min;
        assert(candidates.has(before) && candidates.has(after));
        expected = candidates.get(target + (after - before - min))?.[0];
      } else if (matching.length === 2) group = "fold";
      assert(Number.isFinite(expected));
      cases.push({
        group,
        local: fieldsAt(source[0]),
        start: source[0],
        expected,
      });
    }
  }
  return cases;
}

// Use overlap lengths, with no division or rounding of box endpoints.
export function intersectingTiles([x, y, w, h]) {
  assert([x, y, w, h].every(Number.isFinite) && w >= 0 && h >= 0);
  assert(
    x >= -96 && y >= -96 && x + w <= 96 && y + h <= 96,
    "Box exceeds the reference grid",
  );
  const tiles = [];
  for (let row = -6; row < 6; row++) {
    for (let col = -6; col < 6; col++) {
      if (
        Math.min(x + w, 16 * (col + 1)) > Math.max(x, 16 * col) &&
        Math.min(y + h, 16 * (row + 1)) > Math.max(y, 16 * row)
      )
        tiles.push([col, row]);
    }
  }
  return tiles;
}

export function tileCases() {
  const cases = [],
    seen = new Set();
  const add = (group, ...box) => {
    const id = box.join(",");
    if (seen.has(id)) return;
    seen.add(id);
    cases.push({ group, box, expected: intersectingTiles(box) });
  };
  const eps = 1 / 1024;
  for (let x = -48; x <= 48; x += 16)
    for (let y = -48; y <= 48; y += 16) {
      for (const w of [16, 32])
        for (const h of [16, 32]) add("contact", x, y, w, h);
      add("empty", x, y, 0, 16);
      add("empty", x, y, 16, 0);
      add("empty", x + 0.5, y - 0.25, 0, 0);
      for (const d of [eps, 0.25]) {
        add("corner", x - d, y - d, 2 * d, 2 * d);
        add("corner", x - d, y - d, d, d);
        add("negative", -Math.abs(x) - d, -Math.abs(y) - d, 16 + d, 16 + d);
        for (const side of [-d, d]) {
          add("subpixel", x, y + 0.5, 16 + side, 1);
          add("subpixel", x + 0.5, y, 1, 16 + side);
          add("subpixel", x + side, y + side, 16, 16);
        }
      }
    }
  let state = 811;
  function eighths(count) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * count) / 8;
  }
  for (let i = 0; i < 2048; i++)
    add(
      "mixed",
      eighths(1025) - 64,
      eighths(1025) - 64,
      eighths(256) + 0.125,
      eighths(256) + 0.125,
    );
  return cases;
}

export function summarizeCases(
  cases,
  actual,
  expectedFor = (item) => item.expected,
) {
  assert.equal(actual.length, cases.length);
  const groups = {};
  for (const [i, entry] of cases.entries()) {
    const bucket = (groups[entry.group] ??= { total: 0, mismatches: 0 });
    bucket.total++;
    const expected = expectedFor(entry);
    if (JSON.stringify(expected) !== JSON.stringify(actual[i])) {
      bucket.mismatches++;
      if (!bucket.example)
        bucket.example = {
          input: entry.box ?? entry.local,
          expected,
          actual: actual[i],
        };
    }
  }
  return groups;
}

// The release index is the single source for the Progress panel. Only read
// its two tables and its historical notes. Never render Markdown as HTML.
const version = /^\[(v\d+\.\d+\.\d+)\]\(\1\.md\)$/;
const stamp = /^\d{1,2} [A-Z][a-z]{2} \d{4}$/;
const count = /^\d{1,3}(?:,\d{3})*$|^\d+$/;
const number = (s) => Number(s.replaceAll(",", ""));

/** @param {string} text */
export function parseReleaseIndex(text) {
  const releases = [],
    updates = [],
    history = [];
  let section = "",
    since = "";
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      section = line.slice(3).trim();
      const base = section.match(/^Since (v\d+\.\d+\.\d+)$/);
      if (base) since = base[1];
      continue;
    }
    const archive = line.match(/^- \[([^\]]+)\]\(([a-z0-9.-]+\.md)\) (.+)$/);
    if (section === "Between releases" && archive) {
      history.push({ dates: archive[1], file: archive[2], note: archive[3] });
      continue;
    }
    if (!line.startsWith("|") || !line.endsWith("|")) continue;
    const cells = line
      .slice(1, -1)
      .split("|")
      .map((s) => s.trim());
    if (cells.length !== 5 || !cells[4]) continue;
    const [first, second, third, fourth, note] = cells;
    const tag = first.match(version)?.[1];
    if (
      tag &&
      stamp.test(second) &&
      [third, fourth].every((s) => count.test(s))
    ) {
      releases.push({
        tag,
        date: second,
        sets: number(third),
        verified: number(fourth),
        note,
      });
    } else if (
      since &&
      section === "Since " + since &&
      stamp.test(first) &&
      [second, third, fourth].every((s) => count.test(s))
    ) {
      updates.push({
        date: first,
        sets: number(second),
        verified: number(third),
        held: number(fourth),
        note,
      });
    }
  }
  return { releases, updates, history, since };
}

/** @param {string} raw */
export function releaseLink(raw) {
  const site = "https://dmoliveira.github.io/renderfolio/";
  if (raw.startsWith(site + "?")) return "./" + raw.slice(site.length);
  if (!/^(?:\.\.\/)?[a-z0-9][a-z0-9.-]*\.md(?:#[a-z0-9-]+)?$/.test(raw))
    return null;
  return (
    "https://github.com/dmoliveira/renderfolio/blob/main/docs/" +
    (raw.startsWith("../") ? raw.slice(3) : "releases/" + raw)
  );
}

/** @param {string} text */
export function releaseText(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (m.index > last)
      out.push({ label: text.slice(last, m.index), href: null });
    out.push({ label: m[1], href: releaseLink(m[2]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ label: text.slice(last), href: null });
  return out;
}

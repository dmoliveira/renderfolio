// Read the JSON lines printed by replay-sprite-checks.mjs 339.
import { createInterface } from "node:readline";
import assert from "node:assert/strict";

const models = ["Luna", "Terra", "Sol", "Astra"];
const palette = ["#6ce3b8", "#eab5fc", "#ffbd78", "#8cbfff"];
const routes = new Map();
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const { id, route } = JSON.parse(line);
  if (!id.startsWith("339/")) continue;
  assert(!routes.has(id) && route?.cycle && route.corners?.length === 4, id);
  assert(
    route.corners.every((p) => [p.x, p.y].every(Number.isFinite)),
    id,
  );
  routes.set(id, route);
}
const data = models.map((model) => {
  const route = routes.get("339/" + model.toLowerCase() + "/01");
  assert(route, "Missing path for " + model);
  const xs = route.corners.map((p) => p.x),
    ys = route.corners.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const centered = route.corners.map(({ x, y }) => [x - cx, y - cy]);
  return { model, centered, ratio: route.ratio };
});
const points = data.flatMap((d) => d.centered);
const scale = Math.min(
  104 / Math.max(...points.map(([x]) => Math.abs(x))),
  64 / Math.max(...points.map(([, y]) => Math.abs(y))),
);
const panels = data.map(({ model, centered, ratio }, i) => {
  const p = centered.map((pair) =>
    pair.map((v) => (v * scale).toFixed(2)).join(","),
  );
  return `<g transform="translate(${128 + i * 256},127)">
 <rect x="-122" y="-114" width="244" height="228" rx="14" fill="#192332"/>
 <text y="-82" font-weight="700" fill="#fff">${model}</text>
 <rect x="-111" y="-70" width="222" height="140" rx="6" fill="url(#grid)"/>
 <g stroke="${palette[i]}" stroke-width="3">
  <polygon points="${p.join(" ")}" fill="${palette[i]}" fill-opacity=".1" stroke-linejoin="round"/>
  ${p.map((q) => `<circle transform="translate(${q})" r="4.5" fill="#15202d"/>`).join("\n  ")}
 </g>
 <text y="97" fill="${palette[i]}" font-size="17">${ratio.toFixed(3)} ×</text>
</g>`;
});
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 290" width="1024" height="290" role="img" aria-labelledby="title desc">
<title id="title">Four Directions at 960 by 540</title>
<desc id="desc">The corners of each measured walk at the same scale. Longest side divided by shortest. ${data.map((d) => d.model + " " + d.ratio.toFixed(3)).join(", ")}.</desc>
<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="20" height="20"><path d="M20 0H0V20" fill="none" stroke="#324154" stroke-width="1"/></pattern></defs>
<rect width="1024" height="290" rx="17" fill="#0f1621"/>
<g font-size="20" font-family="system-ui, sans-serif" text-anchor="middle">
${panels.join("\n")}
<text x="512" y="271" fill="#c7d4e3" font-size="16">Longest side ÷ shortest side  ·  Same scale for all four paths  ·  960 × 540 viewport</text>
</g>
</svg>`);

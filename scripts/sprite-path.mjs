// Run 1, prompt 339. Measure the route the viewer sees, in CSS pixels.
// This is a two-dimensional screen test, without a perspective correction.
export function observeSpritePath(model) {
  const canvas = document.querySelector(
    model === "terra" ? "#stage" : "#scene",
  );
  const ctx = canvas.getContext("2d"),
    samples = [];
  let paused = false;
  const point = (x, y) => {
    if (paused || samples.length >= 4800) return;
    const p = ctx.getTransform().transformPoint({ x, y });
    samples.push({
      x: (p.x * canvas.clientWidth) / canvas.width,
      y: (p.y * canvas.clientHeight) / canvas.height,
      t: performance.now(),
    });
  };
  if (model === "sol") {
    // Sol's 70×50 frames place the feet two source pixels above the image base.
    const draw = ctx.drawImage;
    ctx.drawImage = function (image, ...args) {
      const ret = draw.call(this, image, ...args);
      if (args.length === 4 && image.width === 70 && image.height === 50)
        point(args[0] + args[2] / 2, args[1] + (args[3] * 48) / 50);
      return ret;
    };
  } else {
    const ellipse = ctx.ellipse;
    ctx.ellipse = function (x, y, rx, ry, ...args) {
      const ret = ellipse.call(this, x, y, rx, ry, ...args);
      if (
        (model === "terra" && rx === 69 && ry === 14) ||
        (model === "luna" && rx === 21 && ry === 5) ||
        (model === "astra" && (rx === 15 || rx === 22) && ry === 4)
      )
        point(x, y);
      return ret;
    };
  }
  window.__spritePath = (mode) => {
    if (mode === "stop") paused = true;
    if (mode === "last") return samples.at(-1);
    if (mode === "recent") return samples.slice(-16);
    return samples;
  };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function routeMetrics(samples) {
  if (
    samples.length < 16 ||
    !samples.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
  )
    return null;
  const xs = samples.map((p) => p.x),
    ys = samples.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs),
    spanY = Math.max(...ys) - Math.min(...ys);
  if (Math.min(spanX, spanY) < 15) return null;
  // These submissions have near-horizontal top and bottom edges. Find four
  // extreme screen positions, then check that the walker followed their edges.
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([dx, dy]) => {
    const project = (p) => (dx * p.x) / spanX + (dy * p.y) / spanY;
    const { x, y } = samples.reduce((best, p) =>
      project(p) > project(best) ? p : best,
    );
    return { x, y };
  });
  const lengths = corners.map((p, i) => distance(p, corners[(i + 1) % 4]));
  if (Math.min(...lengths) < 10) return null;
  const angles = corners.map((p, i) => {
    const q = corners[(i + 3) % 4],
      r = corners[(i + 1) % 4];
    const dot = (q.x - p.x) * (r.x - p.x) + (q.y - p.y) * (r.y - p.y);
    return (
      (180 *
        Math.acos(
          Math.max(-1, Math.min(1, dot / lengths[i] / lengths[(i + 3) % 4])),
        )) /
      Math.PI
    );
  });
  let furthest = 0,
    maxStep = 0;
  const visits = [];
  samples.forEach((p, i) => {
    let best = Infinity;
    for (let n = 0; n < 4; n++) {
      const a = corners[n],
        b = corners[(n + 1) % 4];
      if (distance(a, p) <= 3 && visits.at(-1) !== n) visits.push(n);
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const f = Math.max(
        0,
        Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengths[n] ** 2),
      );
      best = Math.min(best, distance(p, { x: a.x + f * dx, y: a.y + f * dy }));
    }
    furthest = Math.max(furthest, best);
    if (i > 0) maxStep = Math.max(maxStep, distance(p, samples[i - 1]));
  });
  const cycle = visits.some(
    (n, i) =>
      visits[i + 4] === n &&
      [1, -1].some((dir) =>
        [1, 2, 3].every((k) => visits[i + k] === (n + k * dir + 4) % 4),
      ),
  );
  const ratio = Math.max(...lengths) / Math.min(...lengths);
  return {
    frames: samples.length,
    corners,
    lengths,
    angles,
    visits,
    cycle,
    ratio,
    furthest,
    maxStep,
    square:
      cycle &&
      furthest <= 3 &&
      maxStep <= Math.min(...lengths) / 4 &&
      ratio <= 1.05 &&
      angles.every((n) => Math.abs(90 - n) <= 3),
  };
}

export async function walkRoute(view, model, capture = async () => {}) {
  await view.evaluate(observeSpritePath, model);
  const used = new Set();
  const page = view.page();
  const start = Date.now();
  const elapsed = { luna: 17, terra: 16, sol: 9, astra: 19 }[model] * 1000;
  while (Date.now() - start < elapsed) {
    await page.waitForTimeout(250);
    if (used.size >= 4) continue;
    const list = await view.evaluate(() => window.__spritePath("recent"));
    const a = list[0],
      b = list.at(-1);
    if (!a || distance(a, b) < 2) continue;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const sign =
      Math.abs(dx) > Math.abs(dy)
        ? dx < 0
          ? "left"
          : "right"
        : dy < 0
          ? "up"
          : "down";
    if (!used.has(sign)) {
      await capture(sign);
      used.add(sign);
    }
  }
  const points = await view.evaluate(() => window.__spritePath("stop"));
  return routeMetrics(points);
}

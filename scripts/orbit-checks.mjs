// Observe the displayed camera. We never set a pose, touch the controls'
// internal state or infer a response just because animated pixels change.
import { difference } from "./camera-pose.mjs";

function axis({ rotation: [x, y, z, w] }) {
  // Camera-local +Z expressed in world coordinates.
  return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
}

export function orbitStep(start, end) {
  if (!difference(start, end)) return null;
  const a = axis(start),
    b = axis(end);
  const middle = a.map((v, i) => v + b[i]);
  const length = Math.hypot(...middle);
  // A pure orbit at constant radius is perpendicular to this bisector.
  const depth =
    length < 0.1
      ? null
      : middle.reduce(
          (total, v, i) => total + v * (end.position[i] - start.position[i]),
          0,
        ) / length;
  const heading =
    Math.min(Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2])) < 0.1
      ? null
      : Math.atan2(b[0] * a[2] - b[2] * a[0], b[0] * a[0] + b[2] * a[2]);
  return { depth, heading };
}

function reversal(idle, a, b, min) {
  const observed = [idle, a, b].every(Number.isFinite);
  const threshold = observed ? Math.max(min, 3 * Math.abs(idle)) : null;
  const status =
    observed &&
    Math.sign(a) !== Math.sign(b) &&
    Math.min(Math.abs(a), Math.abs(b)) > threshold
      ? "passed"
      : "inconclusive";
  return {
    idle: idle ?? null,
    first: a ?? null,
    second: b ?? null,
    threshold,
    status,
  };
}

export function orbitResult({
  opening,
  still,
  out,
  back,
  settled,
  right,
  left,
}) {
  const idle = orbitStep(opening, still);
  return {
    zoom: reversal(
      idle?.depth,
      orbitStep(still, out)?.depth,
      orbitStep(out, back)?.depth,
      0.02,
    ),
    drag: reversal(
      idle?.heading,
      orbitStep(settled, right)?.heading,
      orbitStep(right, left)?.heading,
      0.05,
    ),
  };
}

export async function exerciseOrbit(page, view) {
  const sample = async (frames = 8) => {
    const from = await view.evaluate(() => window.__renderfolioRenders);
    if (!from) throw Error("No rendered perspective camera");
    const observation = await view.waitForFunction(
      (limit) => {
        if (window.__renderfolioRenders < limit) return false;
        return {
          ...window.__renderfolioPose,
          frame: window.__renderfolioRenders,
        };
      },
      from + frames,
      { timeout: 60000 },
    );
    try {
      return await observation.jsonValue();
    } finally {
      await observation.dispose();
    }
  };
  const drag = async (x, dx) => {
    await page.mouse.move(x, 260);
    await page.mouse.down();
    try {
      await page.mouse.move(x + dx, 260, { steps: 3 });
    } finally {
      await page.mouse.up();
    }
    return sample();
  };
  await page.mouse.move(475, 260);
  const poses = { opening: await sample(3), still: await sample() };
  await page.mouse.wheel(0, 190);
  poses.out = await sample();
  await page.mouse.wheel(0, -280);
  poses.back = await sample();
  poses.settled = await sample(4);
  poses.right = await drag(420, 90);
  poses.left = await drag(550, -155);
  return { ...orbitResult(poses), poses };
}

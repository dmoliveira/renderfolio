// Prompt 294. Follow one mechanic from the service hatch, including the
// intermediate positions that a final "Workshop reached" screen can hide.
const plans = {
  "294/luna/01": { route: "dock", start: [-8.55, 3.5] },
  "294/terra/01": { route: "arm", start: [-9, 1.1] },
  "294/sol/01": {
    route: "queue",
    start: [-7.65 / Math.SQRT2, 7.65 / Math.SQRT2],
  },
  "294/astra/01": {
    route: "arrows",
    start: [7.58 * Math.sin(-0.58), 7.58 * Math.cos(-0.58)],
  },
};
export const gearPlan = (id) => (Object.hasOwn(plans, id) ? plans[id] : null);
const valid = (v) =>
  Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const separation = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const outcome = (ok) => (ok ? "passed" : "failed");

export function summarizeRide(samples, arrived, returned) {
  const unknown = "inconclusive";
  const checks = {
    arrival: unknown,
    scale: unknown,
    crossing: unknown,
    home: unknown,
  };
  if (
    !Array.isArray(samples) ||
    samples.length < 3 ||
    samples.some(
      (s, i) =>
        !s ||
        !Number.isFinite(s.time) ||
        !valid(s.position) ||
        !valid(s.scale) ||
        (i && s.time <= samples[i - 1].time),
    )
  )
    return { checks };
  const start = samples[0];
  const last = samples.at(-1);
  let largest = 0,
    duration = 0,
    gap = 0;
  for (let i = 1; i < samples.length; i++) {
    const step = separation(samples[i].position, samples[i - 1].position);
    const dt = samples[i].time - samples[i - 1].time;
    gap = Math.max(gap, dt);
    if (step > largest) {
      largest = step;
      duration = dt;
    }
  }
  // All original scenes start on the negative x side and end on the
  // positive side. Keep the original central band and two-unit threshold.
  const middle = samples.filter((s) => Math.abs(s.position[0]) < 2).length;
  const crossed = start.position[0] < -2 && last.position[0] > 2;
  if (typeof arrived === "boolean")
    checks.arrival = outcome(
      arrived && separation(start.position, last.position) > 3,
    );
  if (valid(returned))
    checks.home = outcome(separation(start.position, returned) < 0.6);
  if (checks.arrival === "passed") {
    checks.scale = outcome(
      samples.every((s) => separation(start.scale, s.scale) < 1e-5),
    );
    if (crossed && gap <= 250)
      checks.crossing = outcome(middle >= 3 && largest < 2);
  }
  return {
    checks,
    frames: samples.length,
    middle,
    largest,
    durationMs: duration,
    longestGapMs: gap,
    from: start.position,
    to: last.position,
    home: returned,
    initialScale: start.scale,
  };
}

async function trip(page, view, plan, waitMs) {
  const reset = () => view.locator("#home").click();
  const use = () => page.keyboard.press("Space");
  await reset();
  await page.waitForTimeout(730);
  const identified = await view.evaluate(([x, z]) => {
    const scene = window.__renderfolioScene;
    const candidates = scene.children.filter(
      (o) => o.isGroup && Math.hypot(o.position.x - x, o.position.z - z) < 0.12,
    );
    if (candidates.length !== 1) return false;
    const actor = candidates[0];
    const samples = [];
    const read = () => {
      if (!scene.getObjectById(actor.id)) return null;
      const m = actor.matrixWorld.elements;
      return {
        position: m.slice(12, 15),
        scale: [0, 4, 8].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2])),
      };
    };
    let active = true,
      missing = false;
    function sample(time) {
      if (!active) return;
      const pose = read();
      if (!pose || samples.length >= 12000) {
        missing = true;
        return;
      }
      samples.push({ time, ...pose });
      requestAnimationFrame(sample);
    }
    window.__rideProbe = {
      read,
      stop() {
        active = false;
        return missing ? null : samples;
      },
    };
    requestAnimationFrame(sample);
    return true;
  }, plan.start);
  if (!identified)
    return {
      waitMs,
      ...summarizeRide(null),
      reason: "No unique mechanic at the hatch",
    };
  const until = async (condition) =>
    view
      .waitForFunction(condition, null, { timeout: 45000 })
      .then((h) => h.dispose());
  const walk = async (keys, condition) => {
    await page.locator("iframe").focus();
    try {
      for (const key of keys) await page.keyboard.down(key);
      await until(condition);
    } finally {
      for (const key of keys) await page.keyboard.up(key);
    }
  };
  await reset();
  if (waitMs) await page.waitForTimeout(waitMs);
  let arrived = true,
    early;
  try {
    switch (plan.route) {
      case "dock": {
        const state = view.locator("#state");
        await page.keyboard.press("e");
        await until(() =>
          /crossing the city/i.test(
            document.querySelector("#state").textContent,
          ),
        );
        await page.keyboard.press("e");
        await page.waitForTimeout(300);
        early = /crossing the city/i.test(await state.innerText());
        await until(() =>
          /dock in reach/i.test(document.querySelector("#state").textContent),
        );
        await view.locator("#action").click();
        await until(() =>
          /at the workshop/i.test(document.querySelector("#state").textContent),
        );
        await view.locator("#action").click();
        await until(() =>
          /crossing complete/i.test(
            document.querySelector("#state").textContent,
          ),
        );
        break;
      }
      case "arm":
        await until(() => {
          const p = window.__rideProbe.read()?.position;
          return p && p[0] > 7.6 && p[2] < 1.9;
        });
        await walk(["d"], () => window.__rideProbe.read()?.position[0] > 10.1);
        await until(() =>
          /workshop reached/i.test(
            document.querySelector("#status").textContent,
          ),
        );
        break;
      case "queue":
        await use();
        await until(() =>
          /workshop reached/i.test(document.querySelector("#hint").textContent),
        );
        break;
      case "arrows":
        await use();
        await until(() =>
          /board the gear/i.test(document.querySelector("#act").textContent),
        );
        await use();
        await until(() =>
          /step off/i.test(document.querySelector("#act").textContent),
        );
        await use();
        await walk(["w", "d"], () =>
          /workshop reached/i.test(
            document.querySelector("#mission").textContent,
          ),
        );
        break;
      default:
        throw Error("Unrecognized gear route");
    }
  } catch (error) {
    if (error.name !== "TimeoutError") throw error;
    arrived = null;
  }
  await page.waitForTimeout(400);
  const samples = await view.evaluate(() => window.__rideProbe.stop());
  await reset();
  await page.waitForTimeout(1150);
  const home = await view.evaluate(
    () => window.__rideProbe.read()?.position ?? null,
  );
  const result = summarizeRide(samples, arrived, home);
  if (plan.route === "dock")
    result.checks.early =
      typeof early === "boolean" ? outcome(early) : "inconclusive";
  return { waitMs, ...result };
}

export async function exerciseGear(page, view, plan) {
  const trips = [];
  for (const waitMs of plan.route === "queue" ? [0, 1500] : [0])
    trips.push(await trip(page, view, plan, waitMs));
  const outcomes = trips.flatMap((r) => Object.values(r.checks));
  return {
    gear: outcomes.includes("failed")
      ? "failed"
      : outcomes.includes("inconclusive")
        ? "inconclusive"
        : "passed",
    trips,
  };
}

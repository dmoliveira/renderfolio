// Prompt 292, original five-minute players. The opening camera can be an
// aerial view. The valley targets below are points on each model's route.
const plans = {
  "292/luna/01": { valley: [-8, 88], look: "#look", auto: true },
  "292/terra/01": { valley: [0, 34], look: "#look" },
  "292/sol/01": { valley: [-1.8, 13], look: "#walk", progress: "#height" },
  "292/astra/01": { valley: [0, 26], look: "#go" },
};
export function summitPlan(id) {
  return Object.hasOwn(plans, id) ? plans[id] : null;
}

function finite(v, n) {
  return Array.isArray(v) && v.length === n && v.every(Number.isFinite);
}

// Separate facing the valley from seeing the valley. An obstruction can
// block the view even when the horizontal heading is correct.
export function viewChange(peak, back, valley) {
  const unit = (v) => finite(v, 3) && Math.abs(Math.hypot(...v) - 1) < 0.001;
  const a = peak?.dir,
    b = back?.dir;
  if (!unit(a) || !unit(b) || !finite(back?.pos, 3) || !finite(valley, 2))
    return null;
  const dot =
    a.reduce((s, x, i) => s + x * b[i], 0) /
    (Math.hypot(...a) * Math.hypot(...b));
  const turnDegrees =
    (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
  const dx = valley[0] - back.pos[0],
    dz = valley[1] - back.pos[2];
  const divisor = Math.hypot(dx, dz) * Math.hypot(b[0], b[2]);
  const valleyCosine =
    divisor <= 1e-9
      ? null
      : Math.max(-1, Math.min(1, (dx * b[0] + dz * b[2]) / divisor));
  return { turnDegrees, valleyCosine };
}

export function summarizeClimb({ route, peak, back, returned, valley }) {
  const stages = [];
  // Some meters round to 100 just before the final location label changes.
  // Include the observed position after releasing W, before looking back.
  const stops = peak ? [...route, peak] : route;
  for (const { place } of stops)
    if (place && stages.at(-1) !== place) stages.push(place);
  const crossing = stages.findIndex((s) => /river|bridge/i.test(s));
  const winding = stages.findIndex((s) => /switchback|winding/i.test(s));
  const shrine = stages.findIndex((s) => /shrine|summit/i.test(s));
  const values = route.map((p) => p.pct);
  const enough =
    values.every((v) => Number.isFinite(v) && v >= 0 && v <= 100) &&
    new Set(values).size >= 15;
  const completed =
    values[0] === 0 && values.at(-1) === 100 && peak?.pct === 100;
  const view = completed ? viewChange(peak, back, valley) : null;
  const assess = (valid, yes) =>
    !valid ? "inconclusive" : yes ? "passed" : "failed";
  const checks = {
    progress: assess(
      completed && enough,
      values.every((v, i) => i === 0 || v >= values[i - 1]),
    ),
    route: assess(
      completed && Math.min(crossing, winding, shrine) >= 0,
      crossing < winding && winding < shrine,
    ),
    turning: assess(view, view?.turnDegrees > 10),
    towardValley: assess(view?.valleyCosine != null, view?.valleyCosine > 0),
    home: assess(
      completed && Number.isFinite(returned?.pct),
      returned?.pct === 0,
    ),
  };
  return {
    summit: Object.values(checks).includes("failed")
      ? "failed"
      : Object.values(checks).includes("inconclusive")
        ? "inconclusive"
        : "passed",
    checks,
    stages,
    distinctProgress: new Set(values.filter(Number.isFinite)).size,
    view,
    homePercent: returned?.pct ?? null,
  };
}

export async function exerciseSummit(page, view, plan) {
  const read = () =>
    view.evaluate(({ place, progress }) => {
      const t = (s) => document.querySelector(s)?.textContent.trim();
      const eye = window.__renderfolioPose;
      const raw = progress
        ? t(progress)?.match(/([0-9.]+)\s*%/)?.[1]
        : (t("#percent") ??
          t("#pct") ??
          document.querySelector("#fill")?.style.width);
      const pct = Number.parseFloat(raw);
      return {
        place: place ? t(place) : (t("#place") ?? t("#stage")),
        pct: Number.isFinite(pct) ? pct : null,
        pos: eye?.position,
        dir:
          eye &&
          new THREE.Vector3(0, 0, -1)
            .applyQuaternion(new THREE.Quaternion().fromArray(eye.rotation))
            .toArray(),
      };
    }, plan);
  const click = async (selector) => {
    await view.locator(selector).click({ timeout: 6000 });
  };
  const route = [await read()];
  await page.locator("iframe").focus();
  await page.keyboard.down("w");
  try {
    const end = Date.now() + 105000;
    let advanced = Date.now();
    while (Date.now() < end && Date.now() - advanced < 9500) {
      const current = await read();
      if (
        current.pct !== route.at(-1).pct ||
        current.place !== route.at(-1).place
      ) {
        route.push(current);
        advanced = Date.now();
      }
      if (current.pct === 100) {
        await page.waitForTimeout(650);
        break;
      }
      await page.waitForTimeout(155);
    }
  } finally {
    await page.keyboard.up("w");
  }
  await page.waitForTimeout(1000);
  if (route.at(-1).pct !== 100) return summarizeClimb({ route });
  if (
    plan.auto &&
    (await view.locator(plan.look).getAttribute("aria-pressed")) === "true"
  ) {
    await click(plan.look);
    await page.waitForTimeout(1600);
  }
  const peak = await read();
  await click(plan.look);
  await page.waitForTimeout(2100);
  const back = await read();
  await click(plan.home ?? "#home");
  await page.waitForTimeout(2400);
  const returned = await read();
  return {
    ...summarizeClimb({ route, peak, back, returned, valley: plan.valley }),
    peak,
    back,
  };
}

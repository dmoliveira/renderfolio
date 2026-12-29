// Replay the published controls on the four first submissions to Source to Sea.
const routes = {
  luna: {
    label: "#stage",
    start: 0.035,
    play: "#play",
    back: "#reverse",
    length: 404,
  },
  terra: {
    label: "#chapterName",
    start: 0,
    play: "#forward",
    back: "#back",
    length: 390,
  },
  sol: {
    label: "#title",
    start: 0,
    play: "#next",
    back: "#back",
    length: 1600,
  },
  astra: {
    label: "#title",
    start: 0,
    play: "#play",
    back: "#back",
    length: 1600,
  },
};
export function riverPlan(id) {
  const match = /^296\/(luna|terra|sol|astra)\/01$/.exec(id);
  return match && { model: match[1], ...routes[match[1]] };
}
export function assessRiver(plan, journey) {
  const {
    start,
    rapid,
    field,
    paused,
    still,
    reversed,
    delta,
    sea,
    home,
    trace,
  } = journey;
  const stops = [start, rapid, field, delta, sea];
  const downstream =
    stops.every(
      (s, i) =>
        Number.isFinite(s?.progress) &&
        s.progress >= 0 &&
        s.progress <= 1 &&
        (i === 0 || s.progress > stops[i - 1].progress),
    ) &&
    Math.abs(start.progress - plan.start) < 0.003 &&
    sea.progress >= 0.995 &&
    /spring|headwaters/i.test(start.label) &&
    /whitewater|rapids/i.test(rapid.label) &&
    /farmland|floodplain/i.test(field.label) &&
    (plan.model === "terra" ? /estuary/i : /delta/i).test(delta.label) &&
    /estuary/i.test(sea.label);
  const pause =
    downstream &&
    field.progress >= 0.5 &&
    Math.abs(paused.progress - field.progress) < 0.025 &&
    Math.abs(paused.progress - still.progress) < 0.0001 &&
    still.frames - paused.frames >= 5;
  const along = (stop) =>
    ((plan.model === "sol" || plan.model === "astra" ? -1 : 1) * stop.z) /
    plan.length;
  const reverse =
    downstream &&
    along(still) - along(reversed) > 0.003 &&
    along(delta) > along(still) &&
    paused.progress - reversed.progress >= 0.02 &&
    delta.progress > paused.progress;
  const continuity =
    downstream &&
    trace.frames >= 300 &&
    trace.travel > plan.length * 0.9 &&
    Number.isFinite(trace.travel) &&
    trace.invalid === 0 &&
    trace.scenes === 1 &&
    trace.maxStep / plan.length < 0.01 &&
    trace.maxAngle < 15;
  const returned =
    downstream &&
    Math.abs(home.progress - start.progress) < 0.004 &&
    Math.abs(home.z - start.z) < plan.length * 0.01;
  return { downstream, pause, reverse, continuity, returned };
}

// Runs inside the viewer after it has produced its first frame.
function watch({ model, label }) {
  const find = (s) => document.querySelector(s);
  const stats = { frames: 0, invalid: 0, travel: 0, maxAngle: 0, maxStep: 0 };
  const scenes = new Set();
  let last, handle;
  function update() {
    const p = window.__renderfolioPose;
    scenes.add(window.__renderfolioScene.uuid);
    stats.frames++;
    if (!p || ![...p.position, ...p.rotation].every(Number.isFinite))
      stats.invalid++;
    else {
      if (last) {
        const d = Math.hypot(...p.position.map((v, i) => v - last.position[i]));
        const dot = Math.abs(
          p.rotation.reduce((s, v, i) => s + v * last.rotation[i], 0),
        );
        stats.travel += d;
        stats.maxStep = Math.max(stats.maxStep, d);
        stats.maxAngle = Math.max(
          stats.maxAngle,
          (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI,
        );
      }
      last = p;
    }
    handle = requestAnimationFrame(update);
  }
  update();
  window.__riverRead = () => {
    let progress;
    if (model === "luna") progress = find("#seek").valueAsNumber / 1000;
    if (model === "terra") progress = find("#progress").valueAsNumber / 1000;
    if (model === "sol")
      progress = parseFloat(find(".track span").style.width) / 100;
    if (model === "astra")
      progress = parseFloat(find("#rail").getAttribute("aria-valuenow")) / 1600;
    return {
      frames: stats.frames,
      progress,
      z: window.__renderfolioPose.position[2],
      label: find(label).textContent.trim(),
    };
  };
  window.__riverFinish = () => {
    cancelAnimationFrame(handle);
    return { ...stats, scenes: scenes.size };
  };
}

export async function exerciseRiver(page, view, plan, onStop) {
  // Luna replaces each button’s icon every frame. Keyboard activation keeps
  // the target on the button if the icon changes during a pointer gesture.
  const click = (id) =>
    plan.model === "luna"
      ? view.locator(id).press("Enter")
      : view.locator(id).click();
  const read = () => view.evaluate(() => window.__riverRead());
  const journey = {};
  async function at(name, mark, upstream = false) {
    const limit = Date.now() + 180000;
    let best = -Infinity,
      last = Date.now();
    for (;;) {
      const info = await read();
      const progress = upstream ? -info.progress : info.progress;
      if (progress >= (upstream ? -mark : mark)) {
        journey[name] = info;
        if (onStop && name !== "field") await onStop(name, info);
        return;
      }
      if (progress > best) {
        last = Date.now();
        best = progress;
      }
      if (Date.now() - last > 12000 || Date.now() > limit)
        throw Error("River stopped before " + name + " at " + info.progress);
      await page.waitForTimeout(120);
    }
  }
  await click("#home");
  await page.waitForTimeout(plan.model === "terra" ? 6800 : 3000);
  await view.evaluate(watch, plan);
  journey.start = await read();
  if (onStop) await onStop("start", journey.start);
  await click(plan.play);
  await at("rapid", 0.29);
  await at("field", 0.55);
  await click("#play");
  journey.paused = await read();
  if (onStop) await onStop("field", journey.paused);
  await page.waitForTimeout(1350);
  journey.still = await read();
  await click(plan.back);
  await at("reversed", journey.paused.progress - 0.026, true);
  await click(plan.play);
  await at("delta", 0.81);
  await at("sea", 1);
  await page.waitForTimeout(1000);
  journey.trace = await view.evaluate(() => window.__riverFinish());
  await click("#home");
  // Home can animate all the way upstream. Wait for both the indicator and
  // the rendered camera to settle, retaining the last sample on timeout.
  const deadline = Date.now() + 25000;
  do {
    await page.waitForTimeout(175);
    journey.home = await read();
  } while (
    Date.now() < deadline &&
    (Math.abs(journey.home.progress - journey.start.progress) > 0.001 ||
      Math.abs(journey.home.z - journey.start.z) > plan.length * 0.002)
  );
  const checks = assessRiver(plan, journey);
  return {
    river: Object.values(checks).every(Boolean) ? "passed" : "inconclusive",
    checks,
    journey,
  };
}

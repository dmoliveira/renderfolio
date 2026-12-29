// Prompt 293. Distances, dock coordinates and mouse sensitivities come from
// the submitted players. The replay only sends keyboard, mouse and button input.
const plans = {
  "293/terra/01": {
    button: "#dock",
    origin: [25, 25, 36],
    ship: [32, 19, 4],
    ready: "Ashore",
    drag: [-0.006, -0.005],
    route: "quay",
  },
  "293/sol/01": {
    button: "#action",
    origin: [-30, 35, 69],
    ship: [-13, 10, 8],
    ready: "Clock Square",
    drag: [-0.005, -0.005],
    route: "fountain",
  },
  "293/astra/01": {
    button: "#action",
    origin: [-19, 36, 73],
    ship: [-6, 11, 48],
    ready: "South pier",
    drag: [0.006, -0.005],
    route: "pier",
  },
};
export function airshipPlan(id) {
  return Object.hasOwn(plans, id) ? plans[id] : null;
}
const vector = (v) =>
  Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const distance = (a, b) =>
  vector(a) && vector(b) ? Math.hypot(...a.map((n, i) => n - b[i])) : null;

export function summarizeArrival({
  start,
  flight,
  dock,
  square,
  look,
  home,
  rays,
}) {
  const flown = distance(start?.pos, flight?.pos),
    walked = distance(dock?.pos, square?.pos),
    offset = distance(start?.pos, home?.pos);
  const moored = [dock, square, look];
  const size = vector(look?.center)
    ? Math.hypot(...look.center.slice(0, 2))
    : null;
  const result = (ok, pass) =>
    !ok ? "inconclusive" : pass ? "passed" : "failed";
  const aligned = size !== null && size < 0.1 && Math.abs(look.center[2]) < 1;
  const checks = {
    flight: result(flown !== null, flown > 10 && flight?.pos?.[1] > 20),
    landing: result(
      distance(flight?.pos, dock?.pos) !== null,
      dock?.pos?.[1] < 5 && flight?.pos?.[1] - dock?.pos?.[1] > 12,
    ),
    square: result(
      walked !== null && typeof square.status === "string",
      walked > 5 &&
        Math.hypot(square?.pos?.[0], square?.pos?.[2]) < 10 &&
        /square|ashore/i.test(square?.status),
    ),
    sameShip: result(
      Number.isInteger(start?.group) &&
        moored.every((s) => Number.isInteger(s?.group)),
      moored.every((s) => s?.group === start?.group && s?.children > 0),
    ),
    aim: result(size !== null, aligned),
    sight: result(
      aligned &&
        Number.isInteger(rays?.hits) &&
        Number.isInteger(rays?.total) &&
        rays?.total > 0 &&
        rays?.hits >= 0 &&
        rays?.hits <= rays?.total,
      rays?.hits > 0,
    ),
    home: result(offset !== null, offset < 0.75),
  };
  const outcomes = Object.values(checks);
  return {
    airship: outcomes.includes("failed")
      ? "failed"
      : outcomes.includes("inconclusive")
        ? "inconclusive"
        : "passed",
    checks,
    flown,
    walked,
    offset,
    centerError: size,
    rays,
  };
}

// Count the nearest opaque mesh on each sample ray. The HUD, lines,
// hidden geometry and translucent effects are outside this measurement.
export function sightLines(
  id,
  scene = window.__renderfolioScene,
  camera = window.__renderfolioCamera,
  engine = THREE,
) {
  const ship = scene.getObjectById(id);
  if (!ship || !ship.visible) return null;
  const targets = [],
    owned = new Set();
  ship.traverseVisible((obj) => {
    if (obj.isMesh) owned.add(obj);
  });
  scene.traverseVisible((obj) => {
    if (obj.isMesh && obj.layers.test(camera.layers)) targets.push(obj);
  });
  const ray = new engine.Raycaster(),
    ndc = new engine.Vector2();
  ray.layers.mask = camera.layers.mask;
  const cols = 32,
    rows = 18;
  let hits = 0;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      ndc.set((2 * x + 1) / cols - 1, 1 - (2 * y + 1) / rows);
      ray.setFromCamera(ndc, camera);
      const depth = -ray.ray.direction
        .clone()
        .transformDirection(camera.matrixWorldInverse).z;
      ray.near = camera.near / depth;
      ray.far = camera.far / depth;
      const first = ray.intersectObjects(targets, false).find((hit) => {
        const m = hit.object.material;
        const mat = Array.isArray(m) ? m[hit.face?.materialIndex] : m;
        return mat?.visible && (!mat.transparent || mat.opacity >= 1);
      });
      if (first && owned.has(first.object)) hits++;
    }
  return { hits, total: cols * rows };
}

export async function exerciseAirship(page, view, c) {
  const state = (ref = c.ship) =>
    view.evaluate((ref) => {
      const eye = window.__renderfolioCamera,
        p = new THREE.Vector3(...ref);
      const group = window.__renderfolioScene.children.find(
        (g) => g.isGroup && g.visible && g.position.distanceTo(p) < 0.55,
      );
      return {
        pos: eye.getWorldPosition(new THREE.Vector3()).toArray(),
        dir: eye.getWorldDirection(new THREE.Vector3()).toArray(),
        center: p.project(eye).toArray(),
        status: document.querySelector("#status")?.textContent.trim(),
        group: group?.id,
        children: group?.children.length,
      };
    }, ref);
  async function aim(yaw, pitch) {
    const [x, y, z] = (await state()).dir;
    const a = yaw - Math.atan2(x, -z);
    let dx = Math.atan2(Math.sin(a), Math.cos(a)) / c.drag[0],
      dy = (pitch - Math.asin(y)) / c.drag[1];
    while (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6) {
      const u = Math.max(-290, Math.min(290, Math.round(dx))),
        v = Math.max(-150, Math.min(150, Math.round(dy)));
      await page.mouse.move(480, 270);
      await page.mouse.down();
      await page.mouse.move(480 + u, 270 + v, { steps: 8 });
      await page.mouse.up();
      dx -= u;
      dy -= v;
      await page.waitForTimeout(110);
    }
    await page.waitForTimeout(300);
  }
  async function move(key, stop) {
    const end = Date.now() + 25000;
    let prev,
      last = Date.now();
    await page.locator("iframe").focus();
    await page.keyboard.down(key);
    try {
      while (Date.now() < end) {
        await page.waitForTimeout(80);
        const { pos } = await state();
        if (stop(pos)) break;
        if (!prev || distance(prev, pos) > 0.06) {
          last = Date.now();
          prev = pos;
        }
        if (Date.now() - last > 2500) break;
      }
    } finally {
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(580);
  }
  const start = await state(c.origin);
  await move("w", (pos) => distance(pos, start.pos) > 10);
  const flight = await state();
  await view.locator(c.button).click();
  await view.waitForFunction(
    (str) => document.querySelector("#status")?.textContent.includes(str),
    c.ready,
    { timeout: 26000 },
  );
  await page.waitForTimeout(1200);
  const dock = await state();
  if (c.route === "pier") await aim(0, -0.12);
  if (c.route === "quay") {
    await move("w", (p) => p[0] < 2);
    await move("d", (p) => p[2] < 6.5);
  } else
    await move(
      "w",
      (p) => Math.hypot(p[0], p[2]) < (c.route === "pier" ? 9 : 6),
    );
  const square = await state();
  const [x, y, z] = c.ship.map((u, i) => u - square.pos[i]);
  await aim(Math.atan2(x, -z), Math.atan2(y, Math.hypot(x, z)));
  const look = await state();
  const rays = Number.isInteger(look.group)
    ? await view.evaluate(sightLines, look.group)
    : null;
  await view.locator("#home").click();
  await page.waitForTimeout(2450);
  let home = await state(c.origin);
  // The camera can still be easing toward the opening pose on a slow device.
  const limit = Date.now() + 4000;
  while (distance(start.pos, home.pos) >= 0.75 && Date.now() < limit) {
    await page.waitForTimeout(120);
    home = await state(c.origin);
  }
  const samples = { start, flight, dock, square, look, home };
  return { ...summarizeArrival({ ...samples, rays }), samples };
}

// Terrain from prompt 291 is stored in four different layouts. In the
// unindexed submissions, props follow the grid in the same position buffer.
const layouts = {
  luna: { size: 72, cells: 24, radius: 7, margin: 1, indexed: true },
  terra: { size: 80, cells: 20, radius: 3, margin: 0, indexed: true },
  sol: { size: 48, cells: 48, radius: 3, margin: 0, indexed: false },
  astra: { size: 48, cells: 16, radius: 9, margin: 0, indexed: false },
};
export function terrainPlan(id) {
  const match = /^291\/(luna|terra|sol|astra)\/01$/.exec(id);
  if (!match) return null;
  const model = match[1];
  return { model, ...layouts[model] };
}

export function terrainChecks(plan, samples) {
  const min = (2 * plan.radius + 1) ** 2,
    max = (2 * (plan.radius + plan.margin) + 1) ** 2;
  const full =
    samples.length === 5 &&
    samples.every(
      (t) =>
        Number.isInteger(t.count) &&
        t.count >= min &&
        t.count <= max &&
        t.duplicates === 0,
    );
  const trips = [samples[1], samples[3]],
    returns = [samples[2], samples[4]];
  const streamed =
    full &&
    trips.every(
      (t, i) =>
        t.distance >= plan.size * (i ? 4 : 2) && t.evicted > 0 && t.added > 0,
    );
  // Every adjacent pair must supply one complete line of shared vertices.
  const expected =
    2 * (2 * plan.radius + 1) * (2 * plan.radius) * (plan.cells + 1);
  const edges =
    full &&
    samples.every(
      (t) => t.shared >= expected && t.broken === 0 && t.maxSeam <= 1e-5,
    );
  const reloaded =
    streamed &&
    returns.every(
      (t, i) =>
        t.distance < 1 &&
        t.rebuilt >= trips[i].evicted &&
        t.mismatched === 0 &&
        t.evicted === 0,
    );
  const released =
    streamed &&
    trips.every((t) => t.disposed >= t.evicted && t.unreleased === 0);
  return { streamed, edges, reloaded, released };
}

// Run in the isolated replay frame. Keep numerical copies of the original
// heights and colors, not references to meshes that might otherwise be freed.
function observe(plan) {
  const { size, cells, indexed } = plan;
  const vertices = indexed ? (cells + 1) ** 2 : 6 * cells * cells;
  const initial = new Map(),
    disposed = new Set();
  const origin = window.__renderfolioPose.position;
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  function sample(first) {
    const tiles = new Map();
    let duplicates = 0;
    window.__renderfolioScene.traverse((o) => {
      const g = o.geometry;
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        !g?.attributes?.color ||
        g.type !== "BufferGeometry"
      )
        return;
      const p = g.attributes.position;
      if (!p || (indexed ? p.count !== vertices : p.count < vertices)) return;
      const x = p.getX(0),
        z = p.getZ(0);
      if (!Number.isInteger(x / size) || !Number.isInteger(z / size)) return;
      const id = x + "," + z;
      const key = g.uuid;
      if (tiles.has(id)) duplicates++;
      if (g.attributes.color.count < vertices) return;
      tiles.set(id, { x, z, p, key });
      const xyz = p.array.subarray(0, vertices * 3);
      const rgb = g.attributes.color.array.subarray(0, vertices * 3);
      if (first) {
        initial.set(id, { xyz: xyz.slice(), rgb: rgb.slice(), key });
        g.addEventListener("dispose", () => disposed.add(key));
      }
      const saved = initial.get(id);
      tiles.get(id).changed =
        saved && (!same(saved.xyz, xyz) || !same(saved.rgb, rgb));
    });
    let evicted = 0,
      unreleased = 0,
      added = 0,
      rebuilt = 0,
      mismatched = 0,
      shared = 0,
      broken = 0,
      maxSeam = 0;
    for (const [id, ref] of initial) {
      const current = tiles.get(id);
      if (!current) {
        evicted++;
        if (!disposed.has(ref.key)) unreleased++;
      } else {
        if (current.key !== ref.key) rebuilt++;
        if (current.changed) mismatched++;
      }
    }
    for (const [id, tile] of tiles) {
      if (!initial.has(id)) added++;
      // Build a coordinate lookup for the four boundaries, independent of
      // triangle winding or whether each face repeats its vertex data.
      const heights = (tile.heights = new Map());
      for (let k = 0; k < vertices; k++) {
        const x = tile.p.getX(k),
          z = tile.p.getZ(k),
          y = tile.p.getY(k);
        if (![x, y, z].every(Number.isFinite)) {
          broken++;
          continue;
        }
        if (
          x !== tile.x &&
          x !== tile.x + size &&
          z !== tile.z &&
          z !== tile.z + size
        )
          continue;
        const point = x + "," + z;
        if (heights.has(point) && heights.get(point) !== y) broken++;
        heights.set(point, y);
      }
    }
    for (const tile of tiles.values()) {
      for (const [dx, dz] of [
        [size, 0],
        [0, size],
      ]) {
        const neighbor = tiles.get(tile.x + dx + "," + (tile.z + dz));
        if (!neighbor) continue;
        for (let i = 0; i <= cells; i++) {
          const d = (i * size) / cells;
          const k = tile.x + (dx || d) + "," + (tile.z + (dz || d));
          const a = tile.heights.get(k),
            b = neighbor.heights.get(k);
          if (!Number.isFinite(a) || !Number.isFinite(b)) broken++;
          else {
            shared++;
            maxSeam = Math.max(maxSeam, Math.abs(a - b));
          }
        }
      }
    }
    const [x, , z] = window.__renderfolioPose.position;
    return {
      count: tiles.size,
      duplicates,
      evicted,
      unreleased,
      added,
      rebuilt,
      mismatched,
      disposed: disposed.size,
      shared,
      broken,
      maxSeam,
      distance: Math.hypot(x - origin[0], z - origin[2]),
    };
  }
  window.__terrainSample = sample;
}

export async function exerciseTerrain(page, view, plan, onStop) {
  await view.evaluate(observe, plan);
  const samples = [];
  const pose = () => view.evaluate(() => window.__renderfolioPose.position);
  const home = await pose();
  const stop = async (name) => {
    if (plan.model === "luna")
      await view.waitForFunction(
        () => /terrain ready/i.test(document.body.innerText),
        null,
        { timeout: 25000 },
      );
    await page.waitForTimeout(850);
    const reading = await view.evaluate(
      (first) => window.__terrainSample(first),
      samples.length === 0,
    );
    samples.push({ name, ...reading });
    if (onStop) await onStop(name, reading);
  };
  await stop("opening");
  for (const cells of [2.65, 4.65]) {
    const shift = plan.model === "luna" || plan.model === "astra";
    const hold = page.keyboard;
    await page.locator("iframe").focus();
    try {
      if (shift) await hold.down("Shift");
      await hold.down("w");
      const end = Date.now() + 75000;
      let last = Date.now(),
        best = 0;
      while (Date.now() < end) {
        await page.waitForTimeout(180);
        const pos = await pose();
        const d = Math.hypot(pos[0] - home[0], pos[2] - home[2]);
        if (d > cells * plan.size) break;
        if (d > best + 0.1) {
          last = Date.now();
          best = d;
        }
        if (Date.now() - last > 5000) break;
      }
    } finally {
      await hold.up("w");
      if (shift) await hold.up("Shift");
    }
    await stop(cells < 3 ? "near" : "far");
    await view
      .locator(plan.model === "astra" ? "button[onclick]" : "#home")
      .first()
      .click();
    await page.waitForTimeout(1400);
    await stop(cells < 3 ? "firstReturn" : "secondReturn");
  }
  const checks = terrainChecks(plan, samples);
  return {
    terrain: Object.values(checks).every(Boolean) ? "passed" : "inconclusive",
    checks,
    samples,
  };
}

import assert from "node:assert/strict";

// For each anchor compare 27 × 27 patches on a two-pixel grid. Test all
// integer shifts in the search window against the first frame. A low best
// error alone is insufficient when other matches are just as good.
export function shifts(frames, points) {
  const w = 362,
    h = 362;
  assert(frames.length >= 2, "At least two frames required");
  for (const frame of frames)
    assert.equal(frame.length, w * h, "Expected 362 x 362 luma samples");
  for (const [x, y] of Object.values(points))
    assert(
      x >= 35 && x < w - 35 && y >= 29 && y < h - 29,
      "Anchor too close to edge",
    );
  const estimate = (a, b, px, py) => {
    const at = (im, x, y) => im[y * w + x];
    let best = Infinity,
      runner = Infinity,
      bx,
      by;
    const score = (dx, dy, step = 2) => {
      let err = 0,
        n = 0;
      for (let j = py - 13; j <= py + 13; j += step)
        for (let i = px - 13; i <= px + 13; i += step) {
          const d = at(a, i, j) - at(b, i + dx, j + dy);
          err += Math.abs(d);
          n++;
        }
      return err / n;
    };
    const still = score(0, 0);
    for (let y = -16; y <= 16; y++)
      for (let x = -22; x <= 22; x++) {
        const cand = score(x, y);
        if (cand < best) {
          runner = best;
          best = cand;
          bx = x;
          by = y;
        } else if (cand < runner) runner = cand;
      }
    return {
      x: bx,
      y: by,
      err: +best.toFixed(2),
      zero: +still.toFixed(2),
      gap: +(runner - best).toFixed(2),
    };
  };
  const ret = {};
  for (const [label, [x, y]] of Object.entries(points))
    ret[label] = frames.slice(1).map((b) => estimate(frames[0], b, x, y));
  return ret;
}
export const points = {
  branch: [59, 64],
  lantern: [46, 117],
  village: [82, 178],
  window: [220, 78],
  balcony: [214, 220],
};
export const measure = (shifts) => {
  let moving = 0,
    depth = 0;
  const frames = [];
  for (let i = 0; i < shifts.village.length; i++) {
    const v = Object.fromEntries(
      Object.entries(shifts)
        .map(([k, q]) => [k, q[i]])
        .filter(
          ([, p]) =>
            p.err < 24 &&
            p.gap > 0.6 &&
            Math.abs(p.x) < 22 &&
            Math.abs(p.y) < 16,
        ),
    );
    const active = Object.values(v).filter(
      (q) => q.err < 0.8 * q.zero && Math.hypot(q.x, q.y) >= 1,
    );
    if (active.length > 1) moving++;
    const base = v.village;
    let delta = 0;
    if (base) {
      for (const key of ["window", "balcony", "branch", "lantern"]) {
        if (!v[key]) continue;
        delta = Math.max(
          delta,
          Math.hypot(base.x - v[key].x, base.y - v[key].y),
        );
      }
    }
    if (active.length > 0 && delta > 1.4) depth++;
    frames.push({ moving: active.length, offset: +delta.toFixed(1) });
  }
  return { moving, depth, frames };
};

// The caller has selected the moving result. Sample the canvas bitmap rather
// than the surrounding text and icons. Each sample returns one panel of luma.
export async function sceneMotion(child, model, canvas) {
  const page = child.page();
  const capture = async (waitFrames = 1) => {
    const { frame, elapsed, unfilled, sourceSize, shown } =
      await child.evaluate(
        async ({ canvas, waitFrames }) => {
          const c = document.getElementById(canvas);
          if (!c || c.width !== c.height || ![362, 724].includes(c.width))
            throw Error("Unexpected scene canvas");
          for (let i = 0; i < waitFrames; i++)
            await new Promise((r) => requestAnimationFrame(r));
          const elapsed = Math.round(performance.now());
          const scale = c.width / 362;
          const pixels = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          const gray = new Uint8Array(362 * 362);
          let unfilled = 0;
          for (let y = 0; y < 362; y++)
            for (let x = 0; x < 362; x++) {
              let sum = 0;
              for (let j = 0; j < scale; j++)
                for (let i = 0; i < scale; i++) {
                  const p = 4 * ((y * scale + j) * c.width + x * scale + i);
                  sum +=
                    pixels[p] * 0.2126 +
                    pixels[p + 1] * 0.7152 +
                    pixels[p + 2] * 0.0722;
                  if (pixels[p + 3] < 255) unfilled++;
                }
              gray[y * 362 + x] = Math.round(sum / (scale * scale));
            }
          const rect = c.getBoundingClientRect();
          return {
            frame: gray.toBase64(),
            elapsed,
            unfilled,
            sourceSize: c.width,
            shown: [rect.width, rect.height],
          };
        },
        { canvas, waitFrames },
      );
    return {
      frame: Buffer.from(frame, "base64"),
      elapsed,
      unfilled,
      sourceSize,
      shown,
    };
  };
  const data = [];
  for (let i = 0; i < 6; i++) {
    if (i) await page.waitForTimeout(630);
    data.push(await capture());
  }
  const [first] = data;
  const play = child.locator(model === "sol" ? "#pause" : "#play");
  await play.click();
  await page.waitForTimeout(850);
  const a = await capture();
  await page.waitForTimeout(930);
  const b = await capture();
  await play.click();
  await page.waitForTimeout(1140);
  const c = await capture();
  const result = {
    sourceSize: first.sourceSize,
    shown: first.shown,
    sampleMs: data.map((x) => x.elapsed - first.elapsed),
    unfilled: [...data, a, b, c].map((x) => x.unfilled),
    pausedStable: a.frame.equals(b.frame),
    resumedChange: !b.frame.equals(c.frame),
    motion: measure(
      shifts(
        data.map((x) => x.frame),
        points,
      ),
    ),
  };
  // The original submission damps pointer input per frame. Pause the automatic
  // motion, increase depth, then let 82 actual frames settle at each position.
  if (model === "terra") {
    await play.click();
    await child.locator("#depth").press("End");
    const box = await child.locator("#" + canvas).boundingBox();
    const frames = [];
    for (const fraction of [0.05, 0.95, 0.05]) {
      await page.mouse.move(
        box.x + box.width * fraction,
        box.y + box.height / 2,
      );
      frames.push((await capture(82)).frame);
    }
    const tracked = shifts(frames, points);
    result.pointer = measure(tracked);
    result.pointerOffsets = Object.fromEntries(
      Object.entries(tracked).map(([key, offsets]) => [
        key,
        offsets.map((p) => [p.x, p.y]),
      ]),
    );
  }
  return result;
}

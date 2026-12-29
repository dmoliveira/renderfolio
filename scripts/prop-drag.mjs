// Compare rendered locations in CSS pixels. The probe never calls the model's
// drag handlers, reads its variables, or writes into a sprite or the scene.
export function observeProps(selector) {
  const target = document.querySelector(selector);
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  const ids = new WeakMap(),
    positions = new Map();
  let next = 0;
  function anchor(image) {
    const { width: w, height: h } = image;
    let min = Infinity,
      u = 0.5,
      v = 0.5,
      clear = 0,
      visible = 0,
      solid = 0;
    try {
      const p = image.getContext("2d").getImageData(0, 0, w, h).data;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const a = p[(j * w + i) * 4 + 3];
          if (a === 0) clear++;
          if (a === 0) continue;
          visible++;
          if (a >= 160) solid++;
          // Prefer high-alpha pixels, but keep translucent fragments.
          const d =
            (a < 160 ? w * w + h * h : 0) +
            (i + 0.5 - w / 2) ** 2 +
            (j + 0.5 - h / 2) ** 2;
          if (d < min) {
            min = d;
            u = (i + 0.5) / w;
            v = (j + 0.5) / h;
          }
        }
    } catch {
      return null;
    }
    if (!solid && visible === w * h) u = v = 0.5;
    return visible ? { id: ++next, u, v, clear, visible, solid, w, h } : null;
  }
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args);
    if (
      this.canvas !== target ||
      !(image instanceof HTMLCanvasElement) ||
      image.width > 160 ||
      image.height > 160 ||
      args.length > 4
    )
      return result;
    if (!ids.has(image)) ids.set(image, anchor(image));
    const info = ids.get(image);
    if (info) {
      const [x, y, w = image.width, h = image.height] = args;
      const pos = this.getTransform().transformPoint({
        x: x + w * info.u,
        y: y + h * info.v,
      });
      positions.set(info.id, { ...info, x: pos.x, y: pos.y });
    }
    return result;
  };
  window.__propMap = (reset = false) => {
    const points = Array.from(positions.values(), (p) => ({
      ...p,
      x: target.clientLeft + (p.x * target.clientWidth) / target.width,
      y: target.clientTop + (p.y * target.clientHeight) / target.height,
    }));
    if (reset) positions.clear();
    return points;
  };
}

export function compareLayers(a, b, id) {
  const start = new Map(a.map((p) => [p.id, p]));
  if (
    start.size !== a.length ||
    b.length !== a.length ||
    new Set(b.map((p) => p.id)).size !== a.length ||
    !start.has(id) ||
    !b.every((p) => start.has(p.id)) ||
    a.length < 2
  )
    return null;
  let moved = 0,
    neighbors = 0;
  for (const p of b) {
    const q = start.get(p.id),
      d = Math.hypot(q.x - p.x, q.y - p.y);
    if (!Number.isFinite(d)) return null;
    if (p.id === id) moved = d;
    else neighbors = Math.max(d, neighbors);
  }
  return { moved, neighbors };
}

export async function dragProps(view, model, snap = async () => {}) {
  const page = view.page();
  const [canvas, mask, reset, mode] = {
    luna: ["#scene", "#edges", "#reset", "#result"],
    terra: ["#canvas", "#edgesBtn", "#resetBtn", null],
    sol: ["#art", "#edges", "#reset", "[data-mode=cutouts]"],
    astra: ["#view", "#mask", "#reset", "#result"],
  }[model];
  const click = async (selector) => {
    await view.locator(selector).click({ timeout: 9000 });
    await page.waitForTimeout(120);
  };
  if (mode) await click(mode);
  else {
    await view.locator("#compare").press("Home");
    await page.waitForTimeout(160);
  }
  const initiallyOn = ["luna", "terra"].includes(model);
  if (!initiallyOn) await click(mask);
  await snap("edges");
  await view.evaluate(observeProps, canvas);
  await click(mask);
  await snap("ready");
  const read = () => view.evaluate(() => window.__propMap(true));
  const home = (await read()).sort((a, b) => a.x - b.x || a.y - b.y);
  if (home.length < 2 || home.length > 24)
    throw Error("Unexpected number of prop layers");
  const trials = [];
  const mouse = page.mouse;
  for (const point of home) {
    const rect = await view.locator(canvas).boundingBox();
    if (
      !rect ||
      point.x < 0 ||
      point.y < 0 ||
      point.x > rect.width ||
      point.y > rect.height
    )
      throw Error("Layer outside canvas");
    const x = rect.x + point.x,
      y = rect.y + point.y;
    await mouse.move(x, y);
    await mouse.down();
    try {
      await mouse.move(
        x + (point.x < rect.width / 2 ? 21 : -21),
        y + (point.y < rect.height / 2 ? 34 : -34),
        { steps: 6 },
      );
    } finally {
      await mouse.up();
    }
    await page.waitForTimeout(120);
    const delta = compareLayers(home, await read(), point.id);
    if (!trials.length) await snap("first");
    if (trials.length === home.length - 1) await snap("last");
    const button = view.locator(reset);
    if (await button.isEnabled()) await click(reset);
    const back = compareLayers(home, await read(), point.id);
    trials.push({ id: point.id, delta, back });
    if (!back || back.moved > 1 || back.neighbors > 1) break;
  }
  await snap("reset");
  return { home, trials };
}

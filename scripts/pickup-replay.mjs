import { contactMetrics, speedEstimate } from "./pickup-metrics.mjs";

const settings = {
  luna: {
    width: 960,
    height: 320,
    gem: [37, 62],
    radius: 10,
    seek: "seek",
    hit: 620,
    ms: 3.2,
    cap: 60,
  },
  terra: { width: 960, height: 540, gem: [40, 59], radius: 8, cap: 100 },
  astra: {
    selector: "#view",
    gem: [38, 50],
    radius: 6,
    seek: "seek",
    hit: 2000,
    ms: 1,
    cap: 70,
  },
};

function observeScene(config) {
  const proto = CanvasRenderingContext2D.prototype;
  const draw = proto.drawImage,
    arc = proto.arc;
  const scene = (c) =>
    config.selector
      ? c.matches(config.selector)
      : c.width === config.width && c.height === config.height;
  let current = null,
    actor = null,
    reset = null;
  const draws = [];
  function point(ctx, x, y) {
    const p = reset.transformPoint(
      ctx.getTransform().transformPoint(new DOMPoint(x, y)),
    );
    return [p.x, p.y];
  }
  function imageRect(ctx, image, args) {
    let [sx, sy, sw, sh] = [0, 0, image.width, image.height];
    if (args.length === 8) [sx, sy, sw, sh] = args.slice(0, 4);
    const [x, y, w = sw, h = sh] = args.length === 8 ? args.slice(4) : args;
    const start = point(ctx, x, y),
      end = point(ctx, x + w, y + h);
    return {
      sx,
      sy,
      sw,
      sh,
      x: start[0],
      y: start[1],
      width: end[0] - start[0],
      height: end[1] - start[1],
    };
  }
  const alpha = new WeakMap();
  // Identify the painted blue crystal independently of transparent padding
  // and any neighbouring labels left in the rectangle.
  const ink = new WeakMap();
  function crystal(image, rect) {
    const { sx, sy, sw, sh, x, y, width, height } = rect;
    if (!ink.has(image)) {
      const data = image
        .getContext("2d")
        .getImageData(0, 0, image.width, image.height).data;
      const points = [];
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2];
        if (
          data[i + 3] >= 128 &&
          b >= 130 &&
          g >= 65 &&
          b - r >= 35 &&
          g - r >= 20
        )
          points.push([(i / 4) % image.width, Math.floor(i / 4 / image.width)]);
      }
      ink.set(image, points);
    }
    let left = sw,
      top = sh,
      right = 0,
      bottom = 0,
      count = 0;
    for (const [u, v] of ink.get(image)) {
      if (u < sx || u >= sx + sw || v < sy || v >= sy + sh) continue;
      left = Math.min(left, u - sx);
      right = Math.max(right, u - sx + 1);
      top = Math.min(top, v - sy);
      bottom = Math.max(bottom, v - sy + 1);
      count++;
    }
    if (count < 100) return null;
    return {
      center: [
        x + (width * (left + right)) / (2 * sw),
        y + (height * (top + bottom)) / (2 * sh),
      ],
      width: (Math.abs(width) * (right - left)) / sw,
      count,
    };
  }
  function closest({ image, rect }, [ax, ay]) {
    if (!alpha.has(image))
      alpha.set(
        image,
        image.getContext("2d").getImageData(0, 0, image.width, image.height)
          .data,
      );
    const { sx, sy, sw, sh, x, y, width, height } = rect;
    const rgba = alpha.get(image);
    let min = Infinity,
      nearest = null;
    for (let v = 0; v < sh; v++)
      for (let u = 0; u < sw; u++) {
        if (rgba[((sy + v) * image.width + sx + u) * 4 + 3] < 128) continue;
        const dx = x + ((u + 0.5) * width) / sw - ax,
          dy = y + ((v + 0.5) * height) / sh - ay;
        const distance = dx * dx + dy * dy;
        if (distance < min) {
          min = distance;
          const i = ((sy + v) * image.width + sx + u) * 4;
          nearest = {
            pixel: [sx + u, sy + v],
            rgba: Array.from(rgba.subarray(i, i + 4)),
          };
        }
      }
    current.nearest = nearest;
    return Number.isFinite(min) ? Math.sqrt(min) : null;
  }
  proto.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args);
    if (!scene(this.canvas)) return result;
    const w = image.naturalWidth || image.width,
      h = image.naturalHeight || image.height;
    if (w >= 500) {
      current = { gem: null, anchor: null };
      actor = null;
      reset = this.getTransform().inverse();
      draws.push(current);
      if (draws.length > 700) draws.shift();
    } else if (current && image instanceof HTMLCanvasElement) {
      const rect = imageRect(this, image, args);
      if (w === config.gem[0] && h === config.gem[1]) {
        const { x, y, width, height } = rect;
        current.gem = {
          center: [x + width / 2, y + height / 2],
          width: Math.abs(width),
          alpha: this.globalAlpha,
          crystal: crystal(image, rect),
        };
      } else if (w >= 45 && w < 150 && h > 25 && h < 120)
        actor = { image, rect };
    }
    return result;
  };
  proto.arc = function (x, y, r, ...args) {
    const result = arc.call(this, x, y, r, ...args);
    if (current && scene(this.canvas) && r === config.radius) {
      current.anchor = point(this, x, y);
      if (actor) current.paintedDistance = closest(actor, current.anchor);
    }
    return result;
  };
  window.__pickupDraws = draws;
  window.__pickupRecording = false;
  function track(t) {
    if (window.__pickupRecording && current && !config.seek) {
      current.time = parseFloat(
        document.getElementById("progress").style.width,
      );
      current.at = t;
      if(current.time>=window.__pickupTarget){
        // Use the exposed pause control before the screenshot can add
        // latency. Keep stopped frames out of the measured time series.
        window.__pickupRecording=false;
        document.getElementById("pause").click();
      }
    }
    requestAnimationFrame(track);
  }
  if (!config.seek) requestAnimationFrame(track);
}

async function seek(view, config, value) {
  return view.evaluate(
    async ({ id, value }) => {
      const s = document.getElementById(id);
      window.__pickupDraws.length = 0;
      s.value = String(value);
      s.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const data = window.__pickupDraws.at(-1);
      if (+s.value !== value || !data)
        throw Error("Requested timeline frame was not drawn");
      return { ...data, time: value };
    },
    { id: config.seek, value },
  );
}
async function speed(view, model, config, slow) {
  const samples = await view.evaluate(
    async ({ model, config, slow }) => {
      const byId = (id) => document.getElementById(id);
      const toggle = byId("slow");
      const enabled =
        model === "luna"
          ? toggle.checked
          : toggle.getAttribute("aria-pressed") === "true";
      if (enabled !== slow) toggle.click();
      const slider = byId(config.seek);
      slider.value = "100";
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      byId("play").click();
      const values = [];
      for (let i = 0; i < 16; i++) {
        const t = await new Promise((resolve) =>
          requestAnimationFrame(resolve),
        );
        values.push([t, +slider.value * config.ms]);
      }
      return values;
    },
    { model, config, slow },
  );
  return { estimate: speedEstimate(samples, config.cap), samples };
}

export async function checkPickup(view, model, snap = async () => {}) {
  const config = settings[model];
  if (!config) return null;
  await view.evaluate(observeScene, config);
  if (model === "terra") {
    const leg=async(target,id)=>{
      await view.evaluate(({target,id})=>{
        window.__pickupDraws.length=0;
        window.__pickupTarget=target;
        window.__pickupRecording=true;
        document.getElementById(id).click();
      },{target,id});
      await view.waitForFunction(()=>!window.__pickupRecording);
      return view.evaluate(()=>window.__pickupDraws.filter(f=>Number.isFinite(f.time)));
    };
    const start=await leg(47,"replay");
    await snap("before");
    const trace=await leg(56,"pause");
    await snap("after");
    const stop=trace.findIndex((draw,i)=>i>0&&draw.gem?.alpha===0&&trace[i-1].gem?.alpha>0);
    const distinct=start.filter((f,i)=>!i||start[i-1].at!==f.at);
    const rate = speedEstimate(
      distinct.map((f) => [f.at, f.time]),
      config.cap,
    );
    return {
      contact: stop > 0 ? contactMetrics(trace[stop - 1], trace[stop]) : null,
      observations: start.length+trace.length,
      approach:start.at(-1).time,
      periodMs: rate > 0 ? 100 / rate : null,
      near: stop > 0 ? trace.slice(stop - 2, stop + 2) : [],
    };
  }
  const normal = await speed(view, model, config, false);
  const slow = await speed(view, model, config, true);
  const before = await seek(view, config, config.hit - 1);
  await snap("before");
  const after = await seek(view, config, config.hit);
  await snap("after");
  return {
    normal,
    slow,
    contact: contactMetrics(before, after),
    before,
    after,
  };
}

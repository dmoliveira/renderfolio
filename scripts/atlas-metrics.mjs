// A padding rule can mean a two-pixel gap OR a two-pixel border per sprite.
// Report both distances instead of assuming a convention.
export function atlasMetrics(width, height, items) {
  const validDim = (n) => Number.isSafeInteger(n) && n > 0;
  if (
    !validDim(width) ||
    !validDim(height) ||
    !Array.isArray(items) ||
    items.length < 2 ||
    items.length > 512 ||
    width * height > 1e8
  )
    throw RangeError("Invalid atlas dimensions or item count");
  const unique = new Set();
  let used = 0,
    minimumEdge = Infinity,
    minimumGap = Infinity,
    overlaps = 0,
    tooClose = 0,
    withoutBorder = 0;
  for (const [index, item] of items.entries()) {
    const { x, y, w, h } = item;
    if (
      !Number.isSafeInteger(x) ||
      !Number.isSafeInteger(y) ||
      !validDim(w) ||
      !validDim(h) ||
      w > 1e5 ||
      h > 1e5
    )
      throw RangeError("Invalid item");
    minimumEdge = Math.min(minimumEdge, x, y, width - x - w, height - y - h);
    used += w * h;
    unique.add(w + "x" + h);
    for (let j = 0; j < index; j++) {
      const b = items[j];
      const dx = Math.max(x - b.x - b.w, b.x - x - w);
      const dy = Math.max(y - b.y - b.h, b.y - y - h);
      const gap = Math.max(dx, dy);
      if (gap < 0) overlaps++;
      if (gap < 2) tooClose++;
      if (gap < 4) withoutBorder++;
      minimumGap = Math.min(minimumGap, gap);
    }
  }
  const valid = overlaps === 0 && minimumEdge >= 0;
  return {
    width,
    height,
    pieces: items.length,
    sizes: unique.size,
    minimumEdge,
    minimumGap,
    overlaps,
    gapsBelowTwo: tooClose,
    gapsBelowFour: withoutBorder,
    used: valid ? used : null,
    waste: valid ? 100 * (1 - used / (width * height)) : null,
  };
}

// Keep complete passes apart when a UI repaints. Ignore scaled thumbnails, translations
// with fractional destination pixels and the full background sheet.
export function observePacking() {
  if (window === window.top) return;
  const canvases = new WeakMap(),
    records = [];
  function entry(c) {
    if (!canvases.has(c) && records.length < 128) {
      const record = {
        width: c.width,
        height: c.height,
        items: [],
        earlier: null,
        label: c.id || "",
      };
      canvases.set(c, record);
      records.push(record);
    }
    return canvases.get(c);
  }
  function finish(c) {
    const r = canvases.get(c);
    if (!r) return;
    // Only use the previous pass if sampling happens during a redraw.
    if (r.items.length >= 10) {
      const { width, height, items, label } = r;
      r.earlier = { width, height, items, label, truncated: !!r.truncated };
    }
    r.items = [];
    r.truncated = false;
  }
  function add(ctx, x, y, w, h, label) {
    const c = ctx.canvas;
    if (
      ![x, y, w, h].every(Number.isSafeInteger) ||
      w < 3 ||
      h < 3 ||
      w > 1536 ||
      h > 1024 ||
      w * h < 128 ||
      w * h >= c.width * c.height ||
      c.width * c.height > 1400000
    )
      return;
    const r = entry(c);
    if (!r) return;
    if (r.width !== c.width || r.height !== c.height) {
      finish(c);
      r.width = c.width;
      r.height = c.height;
    }
    if (r.items.length >= 512) {
      r.truncated = true;
      return;
    }
    r.label = c.id || r.label;
    r.items.push({ x, y, w, h, method: label });
  }
  // Assigning width or height starts a new pass, even for the same size.
  for (const canvas of [
    globalThis.HTMLCanvasElement,
    globalThis.OffscreenCanvas,
  ]) {
    if (!canvas) continue;
    for (const property of ["width", "height"]) {
      const descriptor = Object.getOwnPropertyDescriptor(
        canvas.prototype,
        property,
      );
      if (!descriptor?.set || !descriptor.configurable) continue;
      Object.defineProperty(canvas.prototype, property, {
        ...descriptor,
        set(value) {
          descriptor.set.call(this, value);
          finish(this);
        },
      });
    }
  }
  const types = [CanvasRenderingContext2D];
  if (typeof OffscreenCanvasRenderingContext2D !== "undefined")
    types.push(OffscreenCanvasRenderingContext2D);
  for (const type of types) {
    const proto = type.prototype;
    const draw = proto.drawImage,
      write = proto.putImageData;
    const clear = proto.clearRect;
    proto.clearRect = function (x, y, w, h) {
      const result = clear.apply(this, arguments);
      const { a, b, c, d, e, f } = this.getTransform();
      if (
        b === 0 &&
        c === 0 &&
        x * a + e <= 0 &&
        y * d + f <= 0 &&
        (x + w) * a + e >= this.canvas.width &&
        (y + h) * d + f >= this.canvas.height
      )
        finish(this.canvas);
      return result;
    };
    if (proto.reset) {
      const reset = proto.reset;
      proto.reset = function () {
        const result = reset.apply(this, arguments);
        finish(this.canvas);
        return result;
      };
    }
    proto.drawImage = function (image, ...args) {
      const result = draw.call(this, image, ...args);
      const tr = this.getTransform();
      if (tr.b !== 0 || tr.c !== 0 || tr.d <= 0 || tr.a <= 0) return result;
      const [w, h] =
        args.length === 8
          ? args.slice(2, 4)
          : [
              image.naturalWidth || image.width,
              image.naturalHeight || image.height,
            ];
      const [x, y, dw = w, dh = h] = args.length === 8 ? args.slice(4) : args;
      if (tr.a * dw === w && tr.d * dh === h)
        add(this, x * tr.a + tr.e, y * tr.d + tr.f, w, h, "draw");
      return result;
    };
    proto.putImageData = function (data, ...args) {
      const result = write.call(this, data, ...args);
      if (args.length === 2)
        add(this, args[0], args[1], data.width, data.height, "write");
      else if (args.length === 6 && args.every(Number.isSafeInteger)) {
        // Dirty rectangles are in source coordinates. Clip to ImageData before
        // translation. Like the browser, ignore the current canvas transform.
        const [dx, dy, x, y, w, h] = args;
        const left = Math.max(0, Math.min(x, x + w)),
          top = Math.max(0, Math.min(y, y + h));
        const right = Math.min(data.width, Math.max(x, x + w)),
          bottom = Math.min(data.height, Math.max(y, y + h));
        add(this, dx + left, dy + top, right - left, bottom - top, "write");
      }
      return result;
    };
  }
  window.__packing = () =>
    records
      .map(({ earlier, ...r }) => (r.items.length >= 10 ? r : earlier))
      .filter(Boolean);
}

// Alpha masking can redraw a complete layout with putImageData. A single
// repeated destination is not sufficient evidence of a second pass. Keep
// both summaries if the full ordered draw and write sequences coincide.
export function packingPass({ width, height, label, items, truncated }) {
  if (truncated) return { width, height, label, truncated: true };
  const half = items.length / 2;
  const masked =
    Number.isInteger(half) &&
    half >= 10 &&
    items.slice(0, half).every(({ x, y, w, h, method }, i) => {
      const other = items[i + half];
      return (
        method === "draw" &&
        other.method === "write" &&
        x === other.x &&
        y === other.y &&
        w === other.w &&
        h === other.h
      );
    });
  const content = masked ? items.slice(half) : items;
  return {
    label,
    ...atlasMetrics(width, height, content),
    items: content,
    ...(masked
      ? {
          beforeMask: atlasMetrics(width, height, items.slice(0, half)),
          totalWrites: items.length,
        }
      : {}),
  };
}

export async function checkPacking(view) {
  const passes = await view.evaluate(() => window.__packing());
  return passes.filter((x) => x.items.length >= 10).map(packingPass);
}

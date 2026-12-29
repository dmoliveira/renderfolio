// Observe only direct reads of the supplied artwork or of an unscaled copy.
// Disconnected and cropped intermediate canvases need not expose a rectangle.
// Count an input rectangle once, regardless of playback length.
export function observeSheet({ sheetWidth: w, sheetHeight: h }) {
  if (window === window.top) return;
  const copies = new WeakSet(),
    sources = new Set(),
    rectangles = new Map();
  const traces = new Map(),
    writes = [],
    strips = new Map();
  const canvasIDs = new WeakMap();
  let serial = 0,
    records = 0,
    truncated = false;
  function key(c) {
    if (!canvasIDs.has(c)) canvasIDs.set(c, ++serial);
    return canvasIDs.get(c);
  }
  function rect(x, y, width, height, method) {
    if (![x, y, width, height].every(Number.isFinite)) return;
    const id = [x, y, width, height].join(",");
    if (rectangles.has(id)) return;
    if (rectangles.size >= 512) {
      truncated = true;
      return;
    }
    rectangles.set(id, { x, y, w: width, h: height, method });
  }
  function isSheet(image) {
    if (copies.has(image)) return true;
    if (
      image instanceof HTMLImageElement &&
      image.naturalWidth === w &&
      image.naturalHeight === h
    ) {
      if (sources.size < 4) sources.add(image.currentSrc || image.src);
      return true;
    }
    return false;
  }
  function transformMatches(ctx) {
    const t = ctx.getTransform();
    return (
      t.a === 1 && t.b === 0 && t.c === 0 && t.d === 1 && t.e === 0 && t.f === 0
    );
  }
  const types = [CanvasRenderingContext2D];
  if (typeof OffscreenCanvasRenderingContext2D !== "undefined")
    types.push(OffscreenCanvasRenderingContext2D);
  for (const type of types) {
    const proto = type.prototype;
    const draw = proto.drawImage,
      read = proto.getImageData,
      write = proto.putImageData;
    proto.drawImage = function (image, ...args) {
      const result = draw.call(this, image, ...args);
      if (isSheet(image)) {
        const fullSource =
          args.length !== 8 ||
          (args[0] === 0 && args[1] === 0 && args[2] === w && args[3] === h);
        if (!fullSource) rect(...args.slice(0, 4), "draw");
        const dest = args.length === 8 ? args.slice(4) : args;
        if (
          fullSource &&
          dest[0] === 0 &&
          dest[1] === 0 &&
          (dest.length === 2 || (dest[2] === w && dest[3] === h)) &&
          this.canvas.width === w &&
          this.canvas.height === h &&
          transformMatches(this)
        )
          copies.add(this.canvas);
      }
      if (
        image instanceof HTMLImageElement &&
        image.naturalWidth <= 900 &&
        image.naturalHeight <= 128
      ) {
        const url = image.currentSrc || image.src;
        if (
          url?.startsWith("data:image/png;base64,") &&
          url.length <= 2 ** 20
        ) {
          if (!strips.has(url) && strips.size < 4)
            strips.set(url, {
              url,
              width: image.naturalWidth,
              height: image.naturalHeight,
              boxes: [],
            });
          const cells = strips.get(url)?.boxes;
          const [x, y, w, h] =
            args.length === 8
              ? args
              : [0, 0, image.naturalWidth, image.naturalHeight];
          if (
            cells &&
            cells.length < 16 &&
            !cells.some((b) => b.x === x && b.y === y && b.w === w && b.h === h)
          )
            cells.push({ x, y, w, h });
        }
      }
      if (this.canvas.isConnected && records < 2000) {
        const id = key(this.canvas);
        if (!traces.has(id)) traces.set(id, new Set());
        const src = args.length === 8 ? args.slice(0, 4) : [];
        traces.get(id).add([key(image), ...src].join(","));
        records++;
      }
      return result;
    };
    proto.getImageData = function (x, y, width, height, ...rest) {
      const result = read.call(this, x, y, width, height, ...rest);
      if (copies.has(this.canvas)) rect(x, y, width, height, "read");
      return result;
    };
    proto.putImageData = function (pixels, ...args) {
      const result = write.call(this, pixels, ...args);
      if (writes.length < 128 && pixels.width * pixels.height <= 65536) {
        let clear = 0,
          solid = 0;
        for (let i = 3; i < pixels.data.length; i += 4) {
          if (pixels.data[i] === 0) clear++;
          if (pixels.data[i] === 255) solid++;
        }
        writes.push({
          width: pixels.width,
          height: pixels.height,
          clear,
          solid,
          soft: pixels.width * pixels.height - clear - solid,
        });
      }
      return result;
    };
  }
  window.__sheetSample = () => ({
    sources: [...sources],
    strips: [...strips.values()],
    rectangles: [...rectangles.values()],
    truncated,
    writes,
    visibleSources: [...traces.values()].map((s) => s.size),
  });
}

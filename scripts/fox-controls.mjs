// Compare RGBA pixels, counting multiple changed channels just once.
export function pixelChanges(a, b) {
  if (a.length !== b.length || a.length % 4)
    throw RangeError("Expected equal-length RGBA buffers");
  const out = {
    pixels: a.length / 4,
    changed: 0,
    above18: 0,
    alpha: 0,
    max: 0,
  };
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(
      Math.abs(a[i] - b[i]),
      Math.abs(a[i + 1] - b[i + 1]),
      Math.abs(a[i + 2] - b[i + 2]),
      Math.abs(a[i + 3] - b[i + 3]),
    );
    if (delta) out.changed++;
    if (delta > 18) out.above18++;
    if (a[i + 3] !== b[i + 3]) out.alpha++;
    out.max = Math.max(out.max, delta);
  }
  return out;
}

const compare = (a, b) =>
  pixelChanges(Buffer.from(a.image, "base64"), Buffer.from(b.image, "base64"));

// Probe only the original Run 1 interfaces with known controls. Select a
// row in the submission, then use the model's own frame buttons.
export async function checkPoses(view, model) {
  const controls = {
    luna: {
      select: "#motionSelect",
      preview: "#preview",
      counter: "#frameName",
      strip: "#strip .frame",
    },
    terra: { select: "#animation", preview: "#hero", counter: "#stageIndex" },
    sol: { select: "#action", preview: "#preview", counter: "#count" },
    astra: { tabs: "nav button", preview: "#preview", counter: "#counter" },
  }[model];
  if (!controls) return null;
  const choose = async (i) => {
    if (controls.tabs) await view.locator(controls.tabs).nth(i).click();
    else await view.locator(controls.select).selectOption({ index: i });
  };
  // Luna exposes individual thumbnails, so the observer can choose an image
  // on either side. This is a selection check, not a test of automatic wrap.
  const step = async (direction) => {
    if (!controls.strip) return view.locator("#" + direction).click();
    const { index, length } = await read();
    const delta = direction === "next" ? 1 : -1;
    await view
      .locator(controls.strip)
      .nth((index - 1 + delta + length) % length)
      .click();
  };
  const read = async (pixels = false) =>
    view.evaluate(
      ({ controls, pixels }) => {
        const label = document.querySelector(controls.counter).textContent;
        const [, index, length] = controls.strip
          ? [
              null,
              label.match(/\d+/)?.[0],
              document.querySelectorAll(controls.strip).length,
            ]
          : (label.match(/(\d+)\s*\/\s*(\d+)/) ?? []);
        if (!index || !length) throw Error("No numeric frame counter");
        const c = document.querySelector(controls.preview);
        const data = pixels
          ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data
          : null;
        return {
          index: Number(index),
          length: Number(length),
          image: data ? new Uint8Array(data.buffer).toBase64() : null,
        };
      },
      { controls, pixels },
    );
  const counts = [];
  const boxes = [];
  for (let i = 0; i < 9; i++) {
    await choose(i);
    const { length } = await read();
    counts.push(length);
    if (controls.strip) {
      if (length > 30) throw RangeError("Unexpected number of frame buttons");
      for (let j = 0; j < length; j++) {
        await view.locator(controls.strip).nth(j).click();
        boxes.push(
          await view.evaluate(() => {
            const [x, y] = document
              .querySelector("#position")
              .textContent.match(/-?\d+/g)
              .map(Number);
            const [w, h] = document
              .querySelector("#dimensions")
              .textContent.match(/\d+/g)
              .map(Number);
            return { x, y, w, h };
          }),
        );
      }
    }
  }
  await choose(1);
  // Selecting a frame also stops automatic playback.
  await step("next");
  const frames = [await read(true)];
  for (let i = 0; i < 7; i++) {
    await step("next");
    frames.push(await read(true));
  }
  const first = frames[0],
    last = frames[7];
  await step("prev");
  const back = await read(true);
  // Also measure a second traversal after Chromium has read back several
  // canvas buffers. Keep the first observation, even if the second differs.
  await step("next");
  const start = await read(true);
  for (let i = 0; i < 7; i++) await step("next");
  const repeat = await read(true);
  return {
    counts,
    ...(controls.strip
      ? { selection: "thumbnails", boxes }
      : { selection: "prev-next" }),
    steps: frames.map((f) => f.index),
    inOrder: frames.every(
      (f, i) => f.length === 7 && f.index === ((first.index - 1 + i) % 7) + 1,
    ),
    distinct: new Set(frames.slice(0, 7).map((f) => f.image)).size,
    wrapped: first.index === last.index,
    wrapPixels: compare(first, last),
    previous: back.index === frames[6].index,
    previousPixels: compare(back, frames[6]),
    repeat: first.index === start.index && start.index === repeat.index,
    repeatPixels: compare(start, repeat),
  };
}

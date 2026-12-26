// A model can serialize a reference into the HTML instead of looking it up
// by filename. Accept an embedded panel only when every decoded pixel agrees.
export async function embeddedReference(page, reference, panel, source) {
  const images = [
    ...source.matchAll(/data:image\/png;base64,[a-zA-Z0-9+/]+={0,2}/g),
  ].map((match) => match[0]);
  if (!images.length) return null;
  return page.evaluate(
    async ({ reference, panel, images }) => {
      async function pixels(url) {
        const picture = new Image();
        picture.src = url;
        await picture.decode();
        const w = picture.naturalWidth,
          h = picture.naturalHeight;
        const ctx = new OffscreenCanvas(w, h).getContext("2d");
        ctx.drawImage(picture, 0, 0);
        return { w, h, data: ctx.getImageData(0, 0, w, h).data };
      }
      const original = await pixels(reference);
      function matches(candidate, x, y) {
        if (x + candidate.w > original.w || y + candidate.h > original.h)
          return false;
        for (let row = 0; row < candidate.h; row++) {
          const offset = 4 * ((y + row) * original.w + x);
          for (let j = 0; j < candidate.w * 4; j++) {
            if (
              original.data[offset + j] !==
              candidate.data[row * 4 * candidate.w + j]
            )
              return false;
          }
        }
        return true;
      }
      for (const url of images) {
        const candidate = await pixels(url).catch(() => null);
        if (!candidate) continue;
        if (
          candidate.w === original.w &&
          candidate.h === original.h &&
          matches(candidate, 0, 0)
        )
          return "Embedded full image";
        if (!panel) continue;
        const [r, c] = panel;
        const w = original.w / 4,
          h = original.h / 3;
        if (Math.abs(candidate.w - w) >= 1 || Math.abs(candidate.h - h) >= 1)
          continue;
        for (const x of new Set([
          Math.floor((c - 1) * w),
          Math.ceil((c - 1) * w),
        ]))
          for (const y of new Set([
            Math.floor((r - 1) * h),
            Math.ceil((r - 1) * h),
          ]))
            if (matches(candidate, x, y)) return "Embedded panel";
      }
      return null;
    },
    { reference, panel, images },
  );
}

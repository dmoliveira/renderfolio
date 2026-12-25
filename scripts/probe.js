// Capture-only instrumentation. Count active animation frames and submitted geometry,
// including shadows and other offscreen passes, over a bounded window.
export function probe() {
  const samples = [];
  let calls = 0,
    triangles = 0,
    last = 0;
  for (const type of [
    window.WebGLRenderingContext,
    window.WebGL2RenderingContext,
  ]) {
    if (!type) continue;
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      const original = type.prototype[name];
      if (!original) continue;
      type.prototype[name] = function (...a) {
        calls++;
        const n = name.includes("Arrays") ? a[2] : a[1];
        const instances = name.includes("Instanced") ? a.at(-1) : 1;
        triangles +=
          instances *
          (a[0] === 4
            ? Math.floor(n / 3)
            : [5, 6].includes(a[0])
              ? Math.max(0, n - 2)
              : 0);
        return original.apply(this, a);
      };
    }
  }
  function tick(now) {
    if (calls && last && now > last)
      samples.push([now - last, calls, triangles]);
    if (calls) last = now;
    calls = triangles = 0;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.__rfStats = () => {
    const s = samples.slice(2);
    if (s.length < 2) return {};
    const avg = (i) => s.reduce((sum, v) => sum + v[i], 0) / s.length;
    return {
      frames: s.length,
      fps: +(1000 / avg(0)).toFixed(1),
      minFps: +(1000 / Math.max(...s.map((v) => v[0]))).toFixed(1),
      draws: Math.round(avg(1)),
      triangles: Math.round(avg(2)),
    };
  };
}

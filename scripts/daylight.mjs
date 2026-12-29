// At height one, a ray from a directional light intersects a level XZ plane
// at (-dx/dy, -dz/dy), where d points from the light target to its source.
import { difference as poseChange } from "./camera-pose.mjs";
export function poleShadow(direction) {
  if (
    !Array.isArray(direction) ||
    direction.length !== 3 ||
    !direction.every(Number.isFinite)
  )
    return null;
  const [x, y, z] = direction;
  if (y <= 0) return null;
  const tip = [-x / y, -z / y];
  const length = Math.hypot(...tip);
  return Number.isFinite(length) ? { tip, length } : null;
}
export function assessDaylight(samples) {
  const incomplete = { sun: "inconclusive", samples };
  if (samples.length !== 4) return incomplete;
  const hours = [6, 12, 18, 6];
  const shadows = samples.map((s) => poleShadow(s?.direction));
  if (
    samples.some((s, i) => {
      const motion = poseChange(samples[0]?.pose, s?.pose);
      return (
        !shadows[i] ||
        s.hour !== hours[i] ||
        !s.active ||
        !motion ||
        motion.distance > 0.05 ||
        motion.radians > 0.05
      );
    })
  )
    return incomplete;
  const [a, b, c, d] = shadows;
  if (!a.length || !c.length) return incomplete;
  const cosine =
    (a.tip[0] / a.length) * (c.tip[0] / c.length) +
    (a.tip[1] / a.length) * (c.tip[1] / c.length);
  const swing = (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
  const restored = Math.hypot(a.tip[0] - d.tip[0], a.tip[1] - d.tip[1]);
  const passed =
    swing > 90 && b.length < Math.min(a.length, c.length) && restored <= 0.01;
  return {
    sun: passed ? "passed" : "inconclusive",
    swing,
    restored,
    shadows,
    samples,
  };
}

function sunReading() {
  const lights = [];
  let caster = false,
    receiver = false;
  const scene = window.__renderfolioScene;
  scene?.traverseVisible((o) => {
    if (o.isMesh && o.castShadow) caster = true;
    if (o.isMesh && o.receiveShadow) receiver = true;
    if (o.isDirectionalLight && o.castShadow && o.intensity > 0) {
      const start = o.getWorldPosition(new THREE.Vector3());
      const end = o.target.getWorldPosition(new THREE.Vector3());
      lights.push(start.sub(end).toArray());
    }
  });
  return {
    direction: lights.length === 1 ? lights[0] : null,
    active: Boolean(window.__renderfolioShadows && caster && receiver),
    pose: window.__renderfolioPose,
  };
}

export async function exerciseDaylight(page, view) {
  const slider = view.locator("input[type=range]");
  const units = await slider.evaluate((s) => {
    if (s.min === "6" && s.max === "18") return 1;
    if (s.min === "360" && s.max === "1080") return 60;
    throw new Error("Unexpected day range");
  });
  const samples = [];
  for (const hour of [6, 12, 18, 6]) {
    await slider.fill(String(hour * units));
    await page.waitForTimeout(1400);
    const sample = await view.evaluate(sunReading);
    sample.hour = Number(await slider.inputValue()) / units;
    samples.push(sample);
  }
  return assessDaylight(samples);
}

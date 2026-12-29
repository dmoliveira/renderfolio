// Measurements specific to the archived First Tracks geometry. The controls
// and mesh layouts are deliberately scoped to known runs of this prompt.
import { difference } from "./camera-pose.mjs";
const layers = {
  "270/terra/01": [1400],
  "270/sol/01": [],
  "270/astra/01": [9000],
  "270/luna/02": [2400, 900],
  "270/terra/02": [1700],
  "270/sol/02": [4500],
  "270/astra/02": [7300],
};
export function snowPlan(id) {
  if (!Object.hasOwn(layers, id)) return null;
  return { id, capacities: layers[id], automatic: id.startsWith("270/terra/") };
}

// Runs in the isolated scene. Use the buffer capacity to distinguish snow
// from starfields, chimney smoke and other points drawn by the same renderer.
export function snowReading({ id, capacities }) {
  const scene = window.__renderfolioScene;
  if (!scene) return null;
  const roofs = [],
    marks = [];
  let flakes = 0;
  scene.traverseVisible((o) => {
    const g = o.geometry;
    if (o.isPoints && capacities.includes(g.attributes.position.count))
      flakes += Math.min(g.drawRange.count, g.attributes.position.count);
    if (!o.isMesh) return;
    const note = (value) => roofs.push({ id: o.id, value });
    const stamp = () =>
      marks.push({
        id: o.id,
        opacity: o.material.opacity,
        x: o.position.x,
        z: o.position.z,
      });
    const plane = (width, height) =>
      g.type === "PlaneGeometry" &&
      g.parameters?.width === width &&
      g.parameters.height === height;
    const bootBatch = () => {
      if (!o.count) return;
      marks.push({
        id: o.id,
        count: o.count,
        first: o.instanceColor
          ? Array.from(o.instanceColor.array.slice(0, 3))
          : null,
        x: o.instanceMatrix.array[o.count * 16 - 4],
        z: o.instanceMatrix.array[o.count * 16 - 2],
      });
    };
    switch (id) {
      case "270/terra/01":
        if (
          g.type === "CircleGeometry" &&
          Math.abs(o.scale.x - 0.15) < 1e-5 &&
          Math.abs(o.scale.y - 0.28) < 1e-5
        )
          stamp();
        if (
          o.material.color?.getHex() === 0xf3f7f0 &&
          g.attributes.position.count === 8
        )
          note(o.position.y);
        break;
      case "270/terra/02":
        if (
          g.type === "CircleGeometry" &&
          o.material.color?.getHex() === 0x829f9e
        )
          stamp();
        if (
          g.type === "BoxGeometry" &&
          g.parameters.height === 0.28 &&
          o.material.color?.getHex() === 0xf4f7ef
        )
          note(o.scale.y);
        break;
      case "270/luna/02":
        if (
          o.isInstancedMesh &&
          g.type === "ShapeGeometry" &&
          o.instanceMatrix.count === 1400
        )
          bootBatch();
        if (
          o.morphTargetInfluences?.length &&
          o.material.color?.getHex() === 0xe5eff6
        )
          note(o.morphTargetInfluences[0]);
        break;
      case "270/sol/02":
        if (plane(0.23, 0.4)) stamp();
        if (
          g.type === "BufferGeometry" &&
          o.material.isMeshLambertMaterial &&
          o.castShadow &&
          o.parent === scene
        )
          note(o.position.y);
        break;
      case "270/astra/01":
      case "270/astra/02":
        if (o.isInstancedMesh && g.type === "BoxGeometry") {
          if (id.endsWith("/01") && o.instanceMatrix.count === 360) bootBatch();
          else note(o.position.y);
        }
        if (id.endsWith("/02") && plane(0.285, 0.48)) stamp();
        break;
    }
  });
  const first = marks[0],
    last = marks.at(-1);
  return {
    pose: window.__renderfolioPose,
    slider: document.querySelector("#snow")?.value ?? null,
    flakes,
    roofs,
    tracks: first?.count ?? marks.length,
    first: first ?? null,
    latest: last ? [last.x, last.z] : null,
  };
}

export function snowChanges([start, walk, storm]) {
  const travel = difference(start?.pose, walk?.pose),
    drift = difference(walk?.pose, storm?.pose);
  if (!travel || !drift) return { snow: "inconclusive" };
  const stationary = drift.distance < 0.05 && drift.radians < 0.05;
  const rising = storm.roofs.filter((o) =>
    walk.roofs.some((b) => o.id === b.id && o.value > b.value + 1e-6),
  );
  const a = walk.first,
    b = storm.first;
  let softened = null;
  if (a && storm.tracks === 0) softened = true;
  else if (a && b && a.id === b.id) {
    if (a.first && b.first) softened = b.first.every((v, i) => v > a.first[i]);
    else if (Number.isFinite(a.opacity) && Number.isFinite(b.opacity))
      softened = b.opacity < a.opacity;
  }
  return {
    snow: travel.distance > 0.1 && stationary ? "measured" : "inconclusive",
    travel,
    drift,
    added: walk.tracks - start.tracks,
    softened,
    raised: rising.map((o) => ({
      id: o.id,
      from: walk.roofs.find((b) => b.id === o.id).value,
      to: o.value,
    })),
  };
}

export async function exerciseSnow(page, view, plan) {
  const samples = [];
  const sample = async () =>
    samples.push(await view.evaluate(snowReading, plan));
  if (!plan.automatic) await view.locator("#snow").fill("0");
  await page.waitForTimeout(750);
  await sample();
  await page.locator("iframe").focus();
  await page.keyboard.down("w");
  await page.waitForTimeout(1540);
  await page.keyboard.up("w");
  await page.waitForTimeout(680);
  await sample();
  if (!plan.automatic) await view.locator("#snow").fill("100");
  await page.waitForTimeout(4300);
  await sample();
  return { ...snowChanges(samples), samples };
}

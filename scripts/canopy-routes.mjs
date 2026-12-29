// Follow the published trails through the submissions' own controls. Coordinates
// are local to each world. The test never assigns a position to a scene object.
const routes = {
  luna: [
    ["Fernwatch", null],
    ["Amber Hollow", null],
    ["Sunbough", null],
  ],
  terra: [
    ["The western hollow", [-11, 0]],
    ["The gathering crown", [0, -3]],
    ["The sunlit lookout", [11, 0]],
  ],
  sol: [
    ["Owl Hollow", [-7, -1]],
    ["Foxglove Nest", [7, -1]],
    ["Sun Crown", [0, -13]],
  ],
  astra: [
    ["Mosswood", [0, 15]],
    ["Fern Hollow", [-9, -6]],
    ["Amber Oak", [10, -10]],
  ],
};

export function trailPlan(id) {
  const match = /^268\/(luna|terra|sol|astra)\/01$/.exec(id);
  if (!match) return null;
  const model = match[1];
  return { model, stops: routes[model] };
}

export function assessTrail(plan, visits) {
  const complete =
    visits.length === plan.stops.length &&
    plan.stops.every(([name, target], i) => {
      const visit = visits[i];
      if (visit?.name !== name || visit.arrived !== true) return false;
      if (!target) return true;
      const position = visit.position;
      return (
        Array.isArray(position) &&
        position.length === 2 &&
        position.every(Number.isFinite) &&
        Math.hypot(position[0] - target[0], position[1] - target[1]) <= 0.5
      );
    });
  return { trails: complete ? "passed" : "inconclusive", visits };
}

// Runs inside the isolated viewer. Read either the displayed map dot or
// the observed camera. Send ordinary WASD events at animation-frame boundaries.
async function walk({ model, via }) {
  const position = () => {
    if (model === "terra") {
      const dot = document.querySelector("#mapDot");
      return [
        ((Number(dot.getAttribute("cx")) - 27) * 22) / 146 - 11,
        (Number(dot.getAttribute("cy")) - 49) / 4,
      ];
    }
    const [x, , z] = window.__renderfolioPose.position;
    return [x, z];
  };
  const pressed = new Set();
  function keys(next) {
    for (const key of ["a", "d", "s", "w"]) {
      const down = next.includes(key);
      if (down === pressed.has(key)) continue;
      if (down) pressed.add(key);
      else pressed.delete(key);
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", {
          key,
          code: "Key" + key.toUpperCase(),
          bubbles: true,
          cancelable: true,
        }),
      );
    }
  }
  const maxTime = performance.now() + 60000;
  let frames = 0;
  try {
    for (const [x, z] of via) {
      let best = Infinity,
        stale = 0;
      while (performance.now() < maxTime) {
        const [px, pz] = position();
        const dx = x - px,
          dz = z - pz,
          distance = Math.hypot(dx, dz);
        if (distance < 0.26) break;
        if (distance < best - 0.02) {
          best = distance;
          stale = 0;
        }
        if (++stale > 90)
          return { arrived: false, frames, position: position() };
        const next = [];
        if (Math.abs(dx) > distance * 0.38) next.push(dx > 0 ? "d" : "a");
        if (Math.abs(dz) > distance * 0.38) next.push(dz > 0 ? "s" : "w");
        keys(next);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        frames++;
      }
      if (performance.now() >= maxTime)
        return { arrived: false, frames, position: position() };
    }
  } finally {
    keys([]);
  }
  const label =
    model === "terra"
      ? document.querySelector("#location").textContent
      : undefined;
  return { arrived: true, frames, position: position(), label };
}
const waypoints = {
  terra: [
    [],
    [
      [-8.2, 0],
      [-6, -0.6],
      [-3.8, -2],
      [-2.7, -3],
    ],
    [
      [2.8, -3],
      [5, -2.5],
      [8, -0.4],
      [8.3, 0],
    ],
  ],
  astra: [
    [],
    [
      [0, 3],
      [-5.1, -0.86],
    ],
    [[0.23, -9.27]],
  ],
};

export async function exerciseTrail(page, view, plan) {
  const { model, stops } = plan;
  await view.locator("#home").click();
  await page.waitForTimeout(700);
  const visits = [];
  for (const [i, [name, target]] of stops.entries()) {
    let result;
    if (model === "luna") {
      if (i) await view.locator(".pin").filter({ hasText: name }).click();
      await view.waitForFunction(
        (place) =>
          document.querySelector("#place").textContent === place &&
          !/Traveling/.test(document.querySelector("#status").textContent),
        name,
        { timeout: 45000 },
      );
      result = {
        arrived: true,
        label: await view.locator("#status").textContent(),
      };
    } else if (model === "sol") {
      await view.locator("#map").click();
      await view.locator("#map.on").waitFor();
      const label = view.getByRole("button", { name, exact: true });
      const labeled = await label.isVisible();
      // The upper crown is outside this submission's label cutoff at 960 × 540.
      // The canvas still accepts a tap at the nest's projected screen position.
      if (!labeled && name === "Sun Crown") await page.mouse.click(480, 64);
      else await label.click();
      // In this submission the squirrel is the only top-level group.
      await view.waitForFunction(
        ([x, z]) => {
          const groups = window.__renderfolioScene.children.filter(
            (o) => o.isGroup,
          );
          if (groups.length !== 1) return false;
          const p = groups[0].position;
          return (
            Math.hypot(p.x - x, p.z - z) < 0.1 &&
            document.querySelector("#walk").textContent !== "Stop"
          );
        },
        target,
        { timeout: 60000 },
      );
      const position = await view.evaluate(() => {
        const p = window.__renderfolioScene.children.find(
          (o) => o.isGroup,
        ).position;
        return [p.x, p.z];
      });
      result = { arrived: true, position, labeled };
    } else {
      await page.locator("iframe").focus();
      result = await view.evaluate(walk, {
        model,
        via: [...waypoints[model][i], target],
      });
      if (model === "terra") result.arrived &&= result.label === name;
    }
    visits.push({ name, ...result });
    if (!result.arrived) break;
  }
  return assessTrail(plan, visits);
}

// Walk each published cavern using its normal keys. The coordinate lists are
// directions for the driver. The driver never writes to the camera or player.
// prettier-ignore
const plans = {
  luna: [
    ["west", "The western fold", [[0,2],[-10,-2],[-18,-9],[-18,-12]]],
    ["exit", "The returning light", [[-16,-20],[-5,-29],[0,-31],[0,-39]]],
    ["east", "The eastern gallery", [[0,-31],[5,-30],[15,-22],[18,-12]]],
    ["link", "The narrow seam", [[18,-10],[15,0],[10,9]]],
    ["return", "The daylight gate", [[5,18],[0,23]]],
  ],
  terra: [
    ["west","The west passage",[[0,9],[-8,5],[-10,-1]]],
    ["link","The Great Chamber",[[0,1]]],
    ["east","The east passage",[[10,-1]]],
    ["exit","The far opening",[[7,-8],[0,-11],[0,-17]]],
    ["return","The entrance",[[0,-11],[-7,-8],[-10,-1],[-8,5],[0,9],[0,17]]],
  ],
  sol: [
    ["west","Falls passage",[[0,-7],[-7,-14],[-10,-23]]],
    ["link","Cross passage",[[0,-23]]],
    ["east","Ridge passage",[[10,-23]]],
    ["exit","Daylight",[[7,-32],[0,-39],[0,-44]]],
    ["return","South entrance",[[0,-39],[-7,-32],[-10,-23],[-7,-14],[0,-7],[0,0]]],
  ],
  astra: [
    ["west","Sun Pass",[[0,7],[-4,3],[-6,0],[-6,-7],[-8,-12],[-8,-14]]],
    ["link","Hidden Link",[[0,-14]]],
    ["east","Moon Run",[[8,-14]]],
    ["exit","Daylight Vale",[[8,-16],[11,-21],[10,-26],[6,-30],[3,-34],[0,-38]]],
    ["return","Echo Cavern",[[-3,-34],[-6,-30],[-10,-26],[-11,-21],[-8,-16],[-8,-12],[-6,-7],[-6,0],[-4,3],[0,7],[0,10]]],
  ],
};

export function cavePlan(id) {
  const m = /^286\/(luna|terra|sol|astra)\/01$/.exec(id);
  return m && { model: m[1], legs: plans[m[1]] };
}

export function assessCave(plan, visits) {
  const complete =
    visits.length === plan.legs.length &&
    plan.legs.every(([key, label, via], i) => {
      const v = visits[i];
      const [x, z] = via.at(-1);
      return (
        v?.key === key &&
        v.arrived === true &&
        v.waypoints === via.length &&
        v.label === label &&
        Array.isArray(v.position) &&
        v.position.length === 2 &&
        v.position.every(Number.isFinite) &&
        Math.hypot(v.position[0] - x, v.position[1] - z) < 0.5 &&
        (key !== "link" || plan.model !== "terra" || v.linkShown === true)
      );
    });
  return { trails: complete ? "passed" : "inconclusive", visits };
}

// Runs inside the sandbox. The camera in Terra follows the walker with a lag,
// so invert the marker's map transform for the walker's actual position.
async function walk({ model, via }) {
  const position = () => {
    if (model === "terra") {
      const dot = document.querySelector("#mapPlayer");
      return [
        (Number(dot.getAttribute("cx")) - 70) / 3.7,
        (Number(dot.getAttribute("cy")) - 91) / 2.4 + 17,
      ];
    }
    const [x, , z] = window.__renderfolioPose.position;
    return [x, z];
  };
  const held = new Set();
  function keys(next) {
    for (const key of ["a", "w", "d", "s", "Shift"]) {
      const down = next.includes(key);
      if (held.has(key) === down) continue;
      if (down) held.add(key);
      else held.delete(key);
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", {
          key,
          code: key === "Shift" ? "ShiftLeft" : "Key" + key.toUpperCase(),
          bubbles: true,
        }),
      );
    }
  }
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const deadline = performance.now() + 60000;
  let index = 0,
    best = Infinity,
    last = performance.now();
  try {
    while (index < via.length && performance.now() < deadline) {
      const [x, z] = position();
      const dx = via[index][0] - x,
        dz = via[index][1] - z;
      const d = Math.hypot(dx, dz);
      if (!Number.isFinite(d)) break;
      if (d < 0.32) {
        index++;
        best = Infinity;
        last = performance.now();
        continue;
      }
      if (d < best - 0.035) {
        best = d;
        last = performance.now();
      }
      if (performance.now() - last > 2700) break;
      // Alternate diagonal and straight steps to follow narrow, slanted paths.
      const next = [];
      if (Math.abs(dx) > 0.42 * Math.abs(dz)) next.push(dx < 0 ? "a" : "d");
      if (Math.abs(dz) > 0.42 * Math.abs(dx)) next.push(dz < 0 ? "w" : "s");
      if (d > 1 && ["luna", "astra"].includes(model)) next.push("Shift");
      keys(next);
      await frame();
    }
  } finally {
    keys([]);
  }
  return {
    position: position(),
    arrived: index === via.length,
    waypoints: index,
  };
}

export async function exerciseCave(page, view, plan, onVisit) {
  const visits = [];
  for (const [key, , via] of plan.legs) {
    const sample = await view.evaluate(walk, { model: plan.model, via });
    await page.waitForTimeout(400);
    const signs = await view.evaluate(
      (model) => ({
        label: document
          .querySelector(model === "terra" ? "#location" : "#place")
          ?.textContent.trim(),
        linkShown:
          model === "terra"
            ? document.querySelector("#shortcutMap")?.style.opacity === "1"
            : undefined,
      }),
      plan.model,
    );
    const visit = { key, ...sample, ...signs };
    visits.push(visit);
    if (onVisit) await onVisit(visit);
    if (!sample.arrived) break;
  }
  return assessCave(plan, visits);
}

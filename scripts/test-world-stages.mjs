import test from "node:test";
import assert from "node:assert/strict";
import { assessStages, stagePlan, sceneSample } from "./world-stages.mjs";

const reading = (value, setting = "0", position = [0, 0, 0]) => ({
  setting,
  pixels: [value, value, value, 255],
  pose: { position, rotation: [0, 0, 0, 1] },
});
const series = () => [reading(10), reading(80, "100"), reading(12)];
test("Stage plans use the controls for the selected iteration", () => {
  for (const prompt of ["261", "262", "263", "264", "266"]) {
    for (const model of ["luna", "terra", "sol", "astra"]) {
      const id = prompt + "/" + model + "/";
      const plan = stagePlan(id + "01");
      if (id === "263/sol/") assert.equal(plan, null);
      else
        assert.ok(plan.wait > 0 && (plan.range || plan.buttons.length === 2));
      if (prompt === "263") {
        const repeat = stagePlan(id + "02");
        assert.ok(repeat.wait > 0);
        assert.equal(repeat.buttons.length, 2);
        assert.notDeepEqual(repeat.buttons, plan?.buttons);
      } else assert.equal(stagePlan(id + "02"), null);
      assert.equal(stagePlan(id + "03"), null);
    }
  }
  for (const id of ["265/sol/01", "261/unknown/01", "264/toString/01"])
    assert.equal(stagePlan(id), null);
});
test("Storm Front compares a clear and a rainy view from a fixed camera", () => {
  assert.equal(stagePlan("272/luna/01"), null);
  assert.deepEqual(stagePlan("272/terra/01").buttons, ["#clear", "#storm"]);
  for (const model of ["terra", "sol", "astra"]) {
    const plan = stagePlan("272/" + model + "/01");
    assert.equal(plan.fixed, true);
    assert.equal(plan.buttons.length, 2);
    assert.notEqual(plan.buttons[0], plan.buttons[1]);
    assert.equal(stagePlan("272/" + model + "/02"), null);
    assert.equal(assessStages(plan, series()).stages, "passed");
    const still = [reading(10), reading(10, "100"), reading(10)];
    assert.equal(assessStages(plan, still).stages, "inconclusive");
    const moved = series();
    moved[1].pose.position = [1, 0, 0];
    assert.equal(assessStages(plan, moved).stages, "inconclusive");
  }
});
test("Two settings and a return distinguish change from drift", () => {
  const result = assessStages({ brighter: true, fixed: true }, series());
  assert.equal(result.stages, "passed");
  assert.deepEqual(result.luma, [10, 80, 12]);
  assert.equal(result.change, 70);
  assert.equal(result.restore, 2);
  for (const last of [reading(80), reading(70), reading(10, "50")]) {
    const s = series();
    s[2] = last;
    assert.equal(assessStages({}, s).stages, "inconclusive");
  }
});
test("Ignore alpha, negligible changes and non-moving sliders", () => {
  for (const second of [
    reading(10, "100"),
    reading(12, "100"),
    reading(70, "0"),
  ]) {
    const s = series();
    s[1] = second;
    s[1].pixels[3] = 0;
    assert.equal(assessStages({}, s).stages, "inconclusive");
  }
});
test("A light control must brighten the scene", () => {
  const s = [reading(80), reading(45, "100"), reading(80)];
  assert.equal(assessStages({}, s).stages, "passed");
  assert.equal(assessStages({ brighter: true }, s).stages, "inconclusive");
});
test("The fixed view checks both the camera position and rotation at both steps", () => {
  for (const i of [1, 2]) {
    for (const pose of [
      null,
      { position: [0, 1, 0], rotation: [0, 0, 0, 1] },
      { position: [0, 0, 0], rotation: [0, 1, 0, 0] },
    ]) {
      const s = series();
      s[i].pose = pose;
      assert.equal(assessStages({ fixed: true }, s).stages, "inconclusive");
    }
  }
});
test("Weak or incomplete readings stay inconclusive", () => {
  for (const pixels of [[], [1, 2], [NaN, 40, 40, 255], null]) {
    const s = series();
    s[2].pixels = pixels;
    assert.equal(assessStages({}, s).stages, "inconclusive");
  }
  assert.equal(assessStages({}, []).stages, "inconclusive");
});

test("Collapsed instances ignore translation and respect draw count", () => {
  const matrices = new Float32Array(16 * 3);
  matrices[12] = 28;
  matrices[13] = 22;
  matrices[14] = -6;
  matrices[15] = 1;
  matrices[16] = 1;
  matrices[21] = 1;
  matrices[26] = 1;
  matrices[31] = 1;
  const objects = [
    { isMesh: true },
    {
      isMesh: true,
      isInstancedMesh: true,
      count: 2,
      instanceMatrix: { array: matrices },
    },
  ];
  globalThis.window = {
    __renderfolioScene: {
      traverseVisible(fn) {
        objects.forEach(fn);
      },
    },
  };
  try {
    const { meshes, collapsedInstances } = sceneSample();
    assert.equal(meshes, 3);
    assert.equal(collapsedInstances, 1);
    objects[1].count = 4;
    assert.equal(sceneSample().collapsedInstances, null);
  } finally {
    delete globalThis.window;
  }
});

test("A reef crossing needs movement and a return near the original station", () => {
  const plan = stagePlan("266/luna/01");
  const samples = series();
  assert.equal(assessStages(plan, samples).stages, "inconclusive");
  samples[1].pose.position = [0, 0, 23];
  assert.equal(assessStages(plan, samples).stages, "passed");
  samples[2].pose.position = [0, 0, 3];
  assert.equal(assessStages(plan, samples).stages, "inconclusive");
});

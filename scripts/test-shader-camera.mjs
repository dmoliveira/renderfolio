import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, difference } from "./camera-pose.mjs";
import {
  shaderCamera,
  shaderPose,
  watchShaderCamera,
} from "./shader-camera.mjs";

const eye = [1, 2, 3];
const forward = shaderPose(eye, [0, 0, -1], "vector");

test("Only reviewed versions use the custom ray camera", () => {
  assert.equal(shaderCamera("278/sol/01").direction, "rot");
  assert.equal(shaderCamera("278/astra/01").direction, "aim");
  assert.equal(shaderCamera("273/luna/01").eye, "uEye");
  for (const id of [
    "278/terra/01",
    "278/sol/02",
    "273/luna/10",
    "../../278/sol/01",
  ])
    assert.equal(shaderCamera(id), null);
});

test("Converts the direction of the center ray for both lake shaders", () => {
  const y = 0.24,
    p = -0.13;
  for (const [kind, sign] of [
    ["negative-z", -1],
    ["positive-z", 1],
  ]) {
    const ray = [
      Math.sin(y) * Math.cos(p),
      Math.sin(p),
      sign * Math.cos(y) * Math.cos(p),
    ];
    const expected = shaderPose(eye, ray, "vector");
    const actual = shaderPose(new Float32Array(eye), [y, p], kind);
    assert(difference(expected, actual).radians < 1e-6);
  }
  assert.equal(
    difference(forward, shaderPose(eye, [0, 0], "positive-z")).radians,
    Math.PI,
  );
});

test("A complete reading needs finite coordinates and a known direction format", () => {
  for (const [e, d, kind] of [
    [null, [0, 0], "negative-z"],
    [eye, [0, 0, 0], "vector"],
    [eye, [Infinity, 0], "negative-z"],
    [eye, [0, 0], "other"],
    [[1, NaN, 3], [0, 0], "positive-z"],
    [eye, null, "vector"],
  ]) {
    assert.equal(shaderPose(e, d, kind), null);
  }
});

test("The observer reads both uniforms from the same live program without replacing their values", () => {
  const view = {};
  class Context {
    isContextLost() {
      return false;
    }
    isProgram(program) {
      return !program.deleted;
    }
    getUniformLocation(program, key) {
      return program[key] ?? null;
    }
    getUniform(program, loc) {
      return loc.value;
    }
  }
  const install = Function(
    "globalThis",
    "window",
    "return (" + watchShaderCamera.toString() + ")",
  )({ WebGL2RenderingContext: Context }, view);
  install(shaderCamera("278/sol/01"), shaderPose);
  const gl = new Context(),
    program = { eye: { value: eye }, rot: { value: [0, 0] } };
  assert.equal(gl.getUniformLocation(program, "eye"), program.eye);
  gl.getUniformLocation({ rot: program.rot }, "rot");
  assert.equal(view.__renderfolioShaderPose, undefined);
  gl.getUniformLocation(program, "rot");
  const read = view.__renderfolioShaderPose;
  const opening = read();
  program.eye.value = [4, 5, 6];
  const moved = read();
  program.eye.value = eye;
  const result = assess({ opening, still: opening, moved, home: read() });
  assert.equal(result.movement, "passed");
  assert.equal(result.home, "passed");
  program.deleted = true;
  assert.equal(read(), null);
});

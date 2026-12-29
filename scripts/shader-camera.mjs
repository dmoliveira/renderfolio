// Some worlds trace rays in a shader instead of moving a perspective camera.
// Opt in only for reviewed combinations of uniform names and conventions.
export function shaderCamera(id) {
  switch (id) {
    case "273/luna/01":
      return { eye: "uEye", direction: "uForward", convention: "vector" };
    case "278/sol/01":
      return { eye: "eye", direction: "rot", convention: "negative-z" };
    case "278/astra/01":
      return { eye: "eye", direction: "aim", convention: "positive-z" };
    default:
      return null;
  }
}

// These functions are serialized into the isolated replay frame.
export function shaderPose(position, direction, convention) {
  if (position?.length !== 3 || !direction) return null;
  const eye = Array.from(position);
  const angles = Array.from(direction);
  if (![...eye, ...angles].every(Number.isFinite)) return null;
  let yaw, pitch;
  if (convention === "vector") {
    if (angles.length !== 3 || Math.abs(Math.hypot(...angles) - 1) > 0.001)
      return null;
    const [x, y, z] = angles;
    yaw = Math.atan2(-x, -z);
    pitch = Math.atan2(y, Math.hypot(x, z));
  } else {
    if (angles.length !== 2) return null;
    if (convention === "negative-z") yaw = -angles[0];
    else if (convention === "positive-z") yaw = angles[0] + Math.PI;
    else return null;
    pitch = angles[1];
  }
  // Both lake shaders pitch the ray before yaw. No roll is applied.
  const a = Math.cos(yaw / 2),
    b = Math.sin(yaw / 2);
  const c = Math.cos(pitch / 2),
    d = Math.sin(pitch / 2);
  return { position: eye, rotation: [a * d, b * c, -b * d, a * c] };
}

export function watchShaderCamera(plan, convert) {
  const proto = globalThis.WebGL2RenderingContext?.prototype;
  if (!proto) return;
  const location = proto.getUniformLocation;
  const seen = new WeakMap();
  proto.getUniformLocation = function (program, name) {
    const handle = location.apply(this, arguments);
    if (handle && (name === plan.eye || name === plan.direction)) {
      const uniforms = seen.get(program) || {};
      uniforms[name] = handle;
      seen.set(program, uniforms);
      if (uniforms[plan.eye] && uniforms[plan.direction]) {
        const gl = this;
        window.__renderfolioShaderPose = () => {
          if (gl.isContextLost() || !gl.isProgram(program)) return null;
          return convert(
            gl.getUniform(program, uniforms[plan.eye]),
            gl.getUniform(program, uniforms[plan.direction]),
            plan.convention,
          );
        };
      }
    }
    return handle;
  };
}

// The Gamepad API reports positions, not the letters printed on a particular
// controller. Keep physical calibration separate from per-result bindings.
export const face = ["Bottom", "Right", "Left", "Top"];
export const slots = [
  ...face,
  "L",
  "R",
  "LT",
  "RT",
  "Select",
  "Start",
  "Left stick",
  "Right stick",
  "Up",
  "Down",
  "Left",
  "Right",
];
export const names = [
  "Bottom button",
  "Right button",
  "Left button",
  "Top button",
  "Left shoulder",
  "Right shoulder",
  "Left trigger",
  "Right trigger",
  "Select / −",
  "Start / +",
  "Left stick press",
  "Right stick press",
  "D-pad up",
  "D-pad down",
  "D-pad left",
  "D-pad right",
  "Left stick right",
  "Left stick down",
  "Right stick right",
  "Right stick down",
];
export const learnOrder = [
  0, 1, 2, 3, 12, 13, 14, 15, 4, 5, 8, 9, 6, 7, 16, 17, 18, 19,
];
export type Calibration = Record<number, string>;
export type Sample = { buttons: boolean[]; axes: number[] };
export const empty = (): Sample => ({
  buttons: Array(16).fill(false),
  axes: [0, 0, 0, 0],
});
const axis = (n: number) => (Number.isFinite(n) && Math.abs(n) <= 1 ? n : 0);
const pressed = (b: GamepadButton | undefined) =>
  !!b?.pressed || (b?.value ?? 0) > 0.5;
export type Device = Pick<Gamepad, "id" | "mapping" | "index"> & {
  layout?: string;
};
type Input = Device & Pick<Gamepad, "buttons" | "axes">;
const digital = (down: boolean): GamepadButton => ({
  pressed: down,
  touched: down,
  value: Number(down),
});
const proPositions = [1, 0, 4, 3, 6, 7, 8, 9, 10, 11, 13, 14];

// The Pro 2 in D-input mode reports one hat switch instead of four buttons.
// North is -1, then seven clockwise steps. The uninitialised 0 and the USB
// neutral value outside [-1,1] must both leave every direction released.
function hat(value: number) {
  const step = (value + 1) * 3.5;
  const n = Math.round(step);
  if (
    !value ||
    !Number.isFinite(step) ||
    n < 0 ||
    n > 7 ||
    Math.abs(step - n) > 0.12
  )
    return [false, false, false, false];
  return [n === 7 || n <= 1, n >= 3 && n <= 5, n >= 5, n >= 1 && n <= 3];
}

// Decode only known raw layouts. Calibration happens afterwards, so a player
// can still match buttons on a reconfigured pad. A standard report always wins.
export function normalize(pad: Gamepad): Input {
  const { id, index, mapping, axes: a, buttons: b } = pad;
  if (
    mapping === "standard" ||
    b.length < 15 ||
    a.length < 4 ||
    !/8bitdo[\s_-]*pro[\s_-]*2\b|2dc8.*\b6006\b/i.test(id)
  )
    return pad;
  // Chromium indexes by HID usage, leaving gaps. Firefox on macOS can expose
  // the descriptor order beginning with the hat. Other reports pack the axes.
  const sparse = a.length >= 10;
  const first =
    a.length === 7 && (/^2dc8-600[36]-/i.test(id) || Math.abs(a[0]) > 1);
  const axes = first ? a.slice(1, 5) : [a[0], a[1], a[2], a[sparse ? 5 : 3]];
  const buttons = proPositions.map((i) => b[i]);
  if (a.length >= 6) {
    const rt = sparse ? 3 : first ? 5 : 4;
    // A digital trigger and its analog axis are the same physical input.
    if (axis(a[rt + 1]) > 0.12) buttons[6] = digital(true);
    if (axis(a[rt]) > 0.12) buttons[7] = digital(true);
  }
  if (a.length === 8) {
    buttons.push(
      ...[a[7] < -0.5, a[7] > 0.5, a[6] < -0.5, a[6] > 0.5].map(digital),
    );
  } else if (sparse || a.length === 7 || a.length === 5) {
    buttons.push(...hat(a[first ? 0 : sparse ? 9 : a.length - 1]).map(digital));
  } else if (b.length >= 20) {
    buttons.push(...b.slice(16, 20));
  }
  return { id, index, mapping, layout: "8BitDo Pro 2", axes, buttons };
}
export function rawInputs(pad: Input) {
  const result = new Set<string>();
  pad.buttons.forEach((b, i) => {
    if (pressed(b)) result.add("b" + i);
  });
  pad.axes.forEach((v, i) => {
    if (Math.abs(axis(v)) > 0.72) result.add((v < 0 ? "-" : "+") + i);
  });
  return result;
}
export function calibrated(
  pad: Input,
  map: Calibration,
  last: Sample,
  zone: number,
): Sample {
  const remapped = new Set(Object.values(map));
  const raw = (i: number) => {
    const id = map[i] ?? "b" + i;
    if (!map[i] && remapped.has(id)) return false;
    const n = Number(id.slice(1));
    if (id[0] === "b") return pressed(pad.buttons[n]);
    return (
      axis(pad.axes[n]) * (id[0] === "-" ? -1 : 1) >
      (last.buttons[i] ? 0.35 : 0.6)
    );
  };
  const buttons = slots.map((_, i) => raw(i));
  const axes = [0, 1, 2, 3].map((i) => {
    // Raw HID layouts may put a resting trigger (-1) where a browser
    // normally reports the right stick. Wait for the player's calibration.
    const id = map[16 + i];
    if (!id && !pad.layout && pad.mapping !== "standard" && i >= 2) return 0;
    if (!id && (remapped.has("+" + i) || remapped.has("-" + i))) return 0;
    const v = id
      ? axis(pad.axes[Number(id.slice(1))]) * (id[0] === "-" ? -1 : 1)
      : axis(pad.axes[i]);
    return Math.sign(v) * Math.max(0, (Math.abs(v) - zone) / (1 - zone));
  });
  return { buttons, axes };
}
export const moving = (s: Sample) =>
  s.buttons.some(Boolean) || s.axes.some((a) => Math.abs(a) > 0.25);
export const sameSample = (one: Sample, two: Sample) =>
  one.buttons.every((v, i) => v === two.buttons[i]) &&
  one.axes.every((v, i) => Math.abs(v - two.axes[i]) < 0.04);
export function devices() {
  if (!navigator.getGamepads) return null;
  try {
    return Array.from(navigator.getGamepads())
      .filter((g): g is Gamepad => !!g && g.connected !== false)
      .map(normalize)
      .sort((a, b) => Number(!!b.layout) - Number(!!a.layout));
  } catch {
    // Some browsers or embedded pages disable the API via Permissions Policy.
    return null;
  }
}
const memory = new Map<string, string>();
export function readPreference(key: string) {
  try {
    return JSON.parse(
      memory.get(key) ?? localStorage.getItem("rf.pad." + key) ?? "null",
    );
  } catch {
    return null;
  }
}
export function savePreference(key: string, data: unknown) {
  const json = JSON.stringify(data);
  memory.set(key, json);
  try {
    localStorage.setItem("rf.pad." + key, json);
    return true;
  } catch {
    return false;
  }
}

export function getCalibration(key: string): Calibration {
  const data = readPreference(key);
  const valid: Calibration = {};
  for (const i of learnOrder) {
    if (
      typeof data?.[i] === "string" &&
      /^[b+-]\d{1,2}$/.test(data[i]) &&
      (i < 16 || data[i][0] !== "b")
    )
      valid[i] = data[i];
  }
  return valid;
}

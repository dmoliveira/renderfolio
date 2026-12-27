import type { Prompt, Run } from "../types";

export function isGame(task: Prompt) {
  return (
    task.game ||
    (task.controls &&
      [
        "Games",
        "Experimental gameplay",
        "Experimental games",
        "Spatial puzzles",
      ].includes(task.subclass))
  );
}

// This table belongs to the viewer. Nothing in it is sent to a model or used
// during capture, scoring or offline replay. A binding names an existing input.
export const directions = {
  arrows: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
  wasd: ["KeyW", "KeyS", "KeyA", "KeyD"],
  cursor: [],
  wheels: ["KeyW", "KeyS", "", ""],
  buttons: ["", "", "#left", "#right"],
  none: [],
};
export type Motion = keyof typeof directions;
export type Binding = readonly [code: string, label: string];
export type Profile = {
  motion: Motion;
  movement: string;
  buttons: readonly Binding[];
  repeat?: boolean;
  incomplete?: boolean;
};

const click: Binding = ["Click", "Click / drag"];
const undo: Binding = ["#undo", "Undo"];
const pause: Binding = ["KeyP", "Pause"];
const jump: Binding = ["Space", "Jump"];
const brake: Binding = ["Space", "Brake"];
const start: Binding = ["Enter", "Continue"];
const turnLeft: Binding = ["ArrowLeft", "Turn left"];
const turnRight: Binding = ["ArrowRight", "Turn right"];
const aim: Binding[] = [
  ["WheelUp", "Zoom in"],
  ["WheelDown", "Zoom out"],
];
const space = (label: string): Binding => ["Space", label];

// Face buttons in physical order — bottom, right, left, top. The shoulder
// buttons always provide a pointer, even on controllers without analog sticks.
function pad(movement: string, ...buttons: Binding[]): Profile {
  return { motion: "arrows", movement, buttons };
}
function point(action: string, ...extra: Binding[]): Profile {
  return {
    motion: "cursor",
    movement: "Move pointer",
    buttons: [["Click", action], ...extra],
  };
}
function still(...buttons: Binding[]): Profile {
  return { motion: "none", movement: "Buttons only", buttons };
}
const gravity = (launch: string) =>
  point("Draw field", [launch, "Launch"], undo, ["#reset", "Reset"]);
const one = (action: string) => still(space(action));
const mirror = pad(
  "Select mirror",
  space("Rotate"),
  ["Digit1", "Mirror 1"],
  ["Digit2", "Mirror 2"],
  ["Digit3", "Mirror 3"],
);
const doors = still(
  ["Digit1", "Turn 1"],
  ["Digit2", "Turn 2"],
  ["Digit3", "Turn 3"],
  start,
);
const routes: Binding[] = [
  ["Digit1", "Route 1"],
  ["Digit2", "Route 2"],
  ["Digit3", "Route 3"],
];
const tilt = pad("Tilt", ["ShiftLeft", "Fine tilt"]);
const echo = (pulse: string, visual: string): Profile => ({
  ...pad(
    "Move",
    [pulse, "Send echo"],
    [visual, "Visual cues"],
    turnLeft,
    turnRight,
  ),
  motion: "wasd",
});
const game: Record<string, Profile> = {
  "004": one("Stack / start"),
  "005": pad("Move", start),
  "006": pad("Floor / ceiling", space("Flip")),
  "007": doors,
  "008": { ...pad("Pilot"), motion: "wasd" },
  "009": { ...pad("Aim / power", space("Launch")), repeat: true },
  "015": pad("Move", jump, ["KeyE", "Interact"], ["KeyJ", "Slash"]),
  "023": point("Choose"),
  "025": pad("Move", click),
  "066": gravity("#launch"),
  "067": pad("Move", click),
  "068": echo("Space", "#visual"),
  "069": point("Choose", undo),
  "070": pad("Move", click),
  "071": pad("Move", jump, ["#run", "Run"], undo),
  "072": one("Hold / release"),
  "073": point("Pick / place"),
  "074": pad("Move", jump, ["Tab", "Switch"]),
  "075": pad("Move", space("Interact")),
  "544": pad("Ride", space("Release")),
  "545": pad("Pitch", ["ArrowUp", "Climb"], ["ArrowDown", "Dive"]),
  "546": pad("Steer / reel", space("Hook / release")),
  "547": pad("Steer / thrust", brake),
  "548": pad("Jump left / right", jump),
  "549": tilt,
  "550": pad("Aim", space("Charge / jump")),
  "551": pad("Skate", brake),
  "552": pad("Thrust / ballast", ["ArrowUp", "Rise"], ["ArrowDown", "Sink"]),
  "553": {
    ...pad(
      "Left wheel",
      ["ArrowUp", "Right forward"],
      ["ArrowDown", "Right reverse"],
    ),
    motion: "wheels",
  },
  "554": pad("Steer / trim", ["KeyE", "Lean right"], ["KeyQ", "Lean left"]),
  "555": pad("Carve", ["ArrowDown", "Brake"], ["ArrowUp", "Tuck"]),
  "556": pad("Drift", space("Pulse")),
  "557": pad("Steer / drive", brake),
  "558": one("Charge / release"),
  "559": pad("Paddle"),
  "560": pad("Shift weight", brake),
  "561": pad("Dive / pull up", ["ArrowDown", "Dive"], ["ArrowUp", "Pull up"]),
  "562": pad("Steer", space("Thrust")),
  "563": pad("Steer", space("Fold")),
  "634": pad("Move", space("Toss"), ["ShiftLeft", "Sneak"]),
  "664": pad("Move", space("Attack")),
};

// Variants are attached to individual archived submissions, never to a
// company or a model family. A later iteration starts with the task defaults.
const variants: Record<string, Profile> = {
  "004/astra/01": still(space("Stack / start"), pause),
  "004/sol/01": still(space("Stack / start"), pause),
  "005/terra/01": pad("Move", click),
  "005/qwen/01": pad("Move", ["KeyN", "Start"], ["KeyG", "Snapshot"], pause),
  "005/sol/01": pad("Move", start, pause),
  "006/astra/01": pad("Floor / ceiling", space("Flip"), pause),
  "006/sol/01": pad("Floor / ceiling", space("Flip"), pause),
  "006/qwen/01": pad("Floor / ceiling", space("Flip"), pause),
  "007/luna/01": mirror,
  "007/terra/01": { ...mirror, movement: "Rotate" },
  "007/qwen/01": point(
    "Rotate",
    ["#bStart", "Start"],
    ["#bPrev", "Previous"],
    ["#bNext", "Next"],
  ),
  "008/luna/01": {
    ...pad("Pilot", ["KeyQ", "Ascend"], ["KeyE", "Descend"]),
    motion: "wasd",
  },
  "009/qwen/01": {
    ...pad(
      "Aim",
      space("Launch"),
      ["KeyW", "More power"],
      ["KeyS", "Less power"],
    ),
    repeat: true,
  },
  "023/terra/01": pad("Move", click),
  "023/sol/01": point("Choose", ["KeyM", "Map"]),
  "025/terra/01": point("Explore", ...aim),
  "025/astra/01": pad("Move", ["Enter", "Select"], ["KeyH", "Hint"]),
  "025/luna/01": pad(
    "Walk",
    click,
    ["Digit1", "Marker 1"],
    ["Digit2", "Marker 2"],
    ["Digit3", "Marker 3"],
  ),
  "025/sol/01": pad("Move", ["KeyE", "Use"], ["Escape", "Return"]),
  "066/luna/01": gravity("Space"),
  "066/sol/01": gravity("#go"),
  "067/astra/01": pad("Move", ["#ok", "Continue"], ["KeyZ", "Undo"]),
  "067/luna/01": pad("Move", space("Wait")),
  "067/sol/01": pad("Move", ["KeyF", "Forecast"], ["KeyZ", "Undo"]),
  "068/luna/01": echo("#ping", "#visual"),
  "068/terra/01": pad("Move / turn", space("Send echo"), [
    "#access",
    "Visual cues",
  ]),
  "069/luna/01": point("Choose", undo, ["#redo", "Redo"]),
  "069/astra/01": point("Select", space("Rewind"), ["KeyZ", "Undo"]),
  "069/sol/01": pad("Timeline", click, ["KeyZ", "Undo"]),
  "070/astra/01": still(...routes, ["Escape", "Exit replay"]),
  "070/luna/01": still(...routes, ["KeyH", "Hide"]),
  "070/sol/01": pad(
    "Move",
    ["KeyE", "Hide"],
    ["ShiftLeft", "Sprint"],
    space("Pause"),
  ),
  "070/terra/01": pad("Move", ["KeyH", "Hide"]),
  "110/luna/01": still(
    ["#choice1", "Option 1"],
    ["#choice2", "Option 2"],
    ["#choice3", "Option 3"],
  ),
  "110/terra/01": still(
    ["#choice1", "Option 1"],
    ["#choice2", "Option 2"],
    ["#choice3", "Option 3"],
  ),
  "110/sol/01": still(
    ["#choice1", "Option 1"],
    ["#choice2", "Option 2"],
    ["#choice3", "Option 3"],
  ),
  "110/astra/01": still(["#hit", "Hit / choose"], ["#slow", "Slow / choose"]),
  "111/luna/01": pad("Walk", click, ["KeyZ", "Undo"]),
  "111/terra/01": pad("Move", jump, ["KeyZ", "Undo"], click),
  "111/sol/01": pad("Walk", click, ["KeyZ", "Undo"], start),
  "111/astra/01": pad("Move", jump, ["KeyZ", "Undo"], click),
  "112/luna/01": point(
    "Choose",
    ["#test", "Run trial"],
    ["#play", "Play / pause"],
  ),
  "112/terra/01": point("Choose", ["#run", "Test creature"]),
  "112/sol/01": point("Choose", ["#run", "Run trial"]),
  "112/astra/01": point("Choose", ["#run", "Run / pause"]),
  "113/luna/01": point("Choose", ["#commit", "Resolve turn"]),
  "113/sol/01": still(
    ["#choice1", "Pump water"],
    ["#choice2", "Trade"],
    ["#choice3", "Generate power"],
  ),
  "113/astra/01": point("Choose", ["#end", "End cycle"]),
  "114/sol/01": pad(
    "Move",
    ["KeyE", "Hold relay"],
    ["KeyR", "Rewind"],
    ["KeyX", "Clear echo"],
  ),
  "114/astra/01": pad(
    "Move",
    ["KeyE", "Use console"],
    ["KeyR", "Rewind"],
    ["KeyC", "Clear recording"],
  ),
  "114/terra/01": pad(
    "Move",
    ["KeyE", "Interact"],
    ["KeyR", "Rewind"],
    ["KeyC", "Clear recording"],
  ),
  "114/luna/01": pad(
    "Move",
    ["KeyE", "Toggle pad"],
    ["KeyR", "Rewind"],
    ["#clear", "Clear recording"],
  ),
  "113/terra/01": still(
    ["#choice1", "Draw water"],
    ["#choice2", "Cultivate food"],
    ["#choice3", "Generate energy"],
    ["#choice4", "Share supplies"],
  ),
  "071/sol/01": pad("Move", jump, click, undo),
  "071/terra/01": point("Draw", ["#run", "Run"]),
  "073/luna/01": point("Aim", space("Pick / place"), ...aim),
  "073/terra/01": point("Pick / place", ...aim),
  "074/luna/01": pad("Move", ["KeyE", "Relay"], ["KeyQ", "Switch"]),
  "074/terra/01": pad("Move", jump, ["KeyE", "Switch"]),
  "075/terra/01": { ...pad("Move", ["#act", "Interact"]), motion: "buttons" },
  "544/luna/01": still(["ShiftLeft", "Hold magnet"], space("Release")),
  "544/sol/01": one("Hold to skate"),
  "545/luna/01": pad("Turn / pitch", space("Circle")),
  "545/sol/01": pad(
    "Bank / pitch",
    ["ArrowUp", "Dive"],
    ["ArrowDown", "Brake"],
  ),
  "545/astra/01": pad("Pitch", space("Launch"), pause),
  "545/terra/01": pad("Pitch", ["ArrowUp", "Slow"], ["ArrowDown", "Dive"]),
  "547/terra/01": pad("Steer / thrust"),
  "548/luna/01": one("Jump"),
  "548/terra/01": pad(
    "Jump left / right",
    ["ArrowRight", "Right"],
    ["ArrowLeft", "Left"],
  ),
  "550/luna/01": { ...game["550"], repeat: true },
  "551/terra/01": pad("Skate"),
  "552/terra/01": pad("Thrust / ballast", ["KeyE", "Neutral"]),
  "554/astra/01": pad(
    "Steer / trim",
    ["KeyL", "Lean right"],
    ["KeyJ", "Lean left"],
  ),
  "554/sol/01": pad("Sail / lean"),
  "554/terra/01": pad(
    "Steer / trim",
    ["KeyD", "Lean right"],
    ["KeyA", "Lean left"],
  ),
  "555/sol/01": pad("Carve", turnLeft, turnRight),
  "555/terra/01": pad("Carve", turnLeft, turnRight),
  "556/astra/01": one("Pulse"),
  "556/sol/01": one("Pulse"),
  "556/terra/01": one("Pulse"),
  "557/sol/01": pad("Steer / drive"),
  "557/terra/01": pad("Steer / drive"),
  "560/astra/01": { ...pad("Shift weight", brake), motion: "wasd" },
  "562/astra/01": still(space("Thrust"), pause),
  "562/sol/01": one("Thrust"),
  "634/luna/01": pad(
    "Move",
    ["KeyE", "Interact"],
    space("Toss"),
    ["ShiftLeft", "Sneak"],
    ["KeyM", "Map"],
  ),
  "634/astra/01": pad("Move", ["Click", "Aim / toss"], ["ShiftLeft", "Sneak"]),
  "664/luna/01": pad("Move", space("Wait"), ["Click", "Confirm"]),
  "664/terra/01": pad("Move"),
};

// The archived source ends before the script closes. Identify the exact
// bytes so a future, complete submission never inherits this warning.
const incomplete = new Set([
  "1f933798b85b9575d7cde96fc9b939d77b12477a94e42ccac93e33c792fe4dc5",
  "95b2f944102203f47f0ca1a7baffa4ccc5851d753aed0e05cc55befcdf5a57a3",
  "0b3494ba9ca020457e36dd489657a117929f96a8f93c841eacb8527bc610e040",
]);
const fallback = pad(
  "Move",
  space("Action"),
  ["KeyE", "Use"],
  ["KeyJ", "Attack"],
  start,
);
export function profile(run: Pick<Run, "id" | "prompt" | "sha256">): Profile {
  if (incomplete.has(run.sha256)) return { ...still(), incomplete: true };
  return variants[run.id] ?? game[run.prompt] ?? fallback;
}

export const keys = [
  "",
  "Click",
  "Space",
  "Enter",
  "ShiftLeft",
  "Tab",
  "Escape",
  ...directions.arrows,
  ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (k) => "Key" + k),
  ...Array.from("1234567890", (k) => "Digit" + k),
  "WheelUp",
  "WheelDown",
];
export function keyName(code: string) {
  if (!code) return "Unassigned";
  if (code.startsWith("#")) return "Button";
  if (code === "ShiftLeft") return "Shift";
  return code
    .replace(/^(Key|Digit)/, "")
    .replace(/^Arrow/, "Arrow ")
    .replace(/^Wheel/, "Wheel ");
}

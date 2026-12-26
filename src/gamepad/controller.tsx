import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Gamepad2,
  MousePointer2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Run } from "../types";
import {
  directions,
  keyName,
  keys,
  profile,
  type Binding,
  type Motion,
} from "./profiles";
import {
  face,
  learnOrder,
  names,
  readPreference,
  savePreference,
  empty,
  getCalibration,
  type Calibration,
} from "./device";
import { Diagram } from "./diagram";
import { usePad, calibrationKey } from "./sample";
import "./controller.css";

type Options = { motion?: Motion; buttons?: string[] };
const motionLabels: Record<Motion, string> = {
  arrows: "Arrow keys",
  wasd: "WASD",
  cursor: "Pointer",
  wheels: "Twin sticks",
  buttons: "On-screen buttons",
  none: "Buttons only",
};
type Props = {
  games: Run[];
  initial: string;
  touch: boolean;
  closeTouch: () => void;
  live: string[];
  title: (r: Run) => string;
  label: (r: Run) => string;
  viewer: boolean;
  launch: (r: Run) => void;
  step: (n: number) => void;
  browse?: (n: number) => void;
  fullscreen: (r: Run) => void;
  close: (r: Run) => void;
  restart: (r: Run) => void;
};

// Keep the selected device when a card is moved into or out of fullscreen.
let sessionDevice = -1;
export function Controller({
  games,
  initial,
  touch,
  closeTouch,
  live,
  title,
  label,
  viewer,
  launch,
  step,
  browse,
  fullscreen,
  close,
  restart,
}: Props) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [selected, select] = useState(initial);
  const [device, setDevice] = useState(sessionDevice);
  const [enabled, enable] = useState(() => readPreference("enabled") !== false);
  const [letters, setLetters] = useState(() =>
    readPreference("labels") === "ABXY" ? "ABXY" : "BAYX",
  );
  const [zone, setZone] = useState(() => {
    const z = readPreference("zone");
    return typeof z === "number" && z >= 0.12 && z <= 0.5 ? z : 0.24;
  });
  const [edits, setEdits] = useState<Record<string, Options>>({});
  const [memoryOnly, temporary] = useState(false);
  const [calibration, setCalibration] = useState<{
    key: string;
    map: Calibration;
  }>();
  const [learn, setLearn] = useState<{
    index: number;
    map: Calibration;
    hint?: string;
  }>();
  const playing = viewer ? games : games.filter((g) => live.includes(g.id));
  const idle = !playing.length;
  const pool = idle ? games : playing;
  const target =
    pool.find((r) => r.id === selected) ??
    pool.find((r) => !profile(r).incomplete) ??
    pool[0];
  const preset = profile(target);
  const key = "run." + target.sha256;
  const custom: Options = edits[key] ?? readPreference(key) ?? {};
  const buttons = face.map((_, i): Binding => {
    const binding = preset.buttons[i] ?? ["", "Unassigned"];
    const code = custom.buttons?.[i];
    if (typeof code !== "string" || code === binding[0] || !keys.includes(code))
      return binding;
    return [code, keyName(code)];
  });
  const motions = Object.keys(directions).filter(
    (m) => ["arrows", "wasd", "cursor"].includes(m) || m === preset.motion,
  );
  const motion =
    custom.motion && motions.includes(custom.motion)
      ? custom.motion
      : preset.motion;
  const adjusted =
    motion !== preset.motion ||
    buttons.some(([code], i) => code !== (preset.buttons[i]?.[0] ?? ""));

  function save(name: string, value: unknown) {
    if (!savePreference(name, value)) temporary(true);
  }
  function edit(value: Options) {
    setEdits((o) => ({ ...o, [key]: value }));
    save(key, value);
  }
  function choose(r: Run) {
    select(r.id);
    const card = document.querySelector<HTMLElement>(
      `article[data-id="${r.id}"]`,
    );
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (!idle) card?.querySelector("iframe")?.focus({ preventScroll: true });
  }
  function view() {
    return document.querySelector<HTMLIFrameElement>(
      viewer ? ".stage iframe" : `article[data-id="${target.id}"] iframe`,
    );
  }
  // Explicitly choosing touch controls suspends hardware input. The tester
  // can still display it while the guide is open, without forwarding moves.
  const listening = enabled && (!touch || visible);
  const { devices, sample } = usePad({
    enabled: listening,
    open: visible,
    device,
    zone,
    calibration,
    learning: !!learn,
    learn: accept,
    profile: { ...preset, motion, buttons },
    idle,
    frame() {
      if (
        document.querySelector(".floating-panel:popover-open") ||
        document.activeElement?.matches(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return null;
      const focus = document.activeElement;
      if (!viewer && focus instanceof HTMLIFrameElement) {
        const game = playing.find(
          (r) => r.id === focus.closest("article")?.dataset.id,
        );
        if (!game) return null;
        if (game !== target) {
          select(game.id);
          return null;
        }
      }
      return idle ? null : view();
    },
    action(type) {
      if (
        document.querySelector(".floating-panel:popover-open") ||
        (!visible &&
          document.activeElement?.matches(
            "input,textarea,select,[contenteditable=true]",
          ))
      )
        return;
      if (type === "guide") {
        panel.current?.togglePopover();
        return;
      }
      if (type === "launch") launch(target);
      if (type === "full") fullscreen(target);
      if (idle && type === "previousGame") browse?.(-1);
      if (idle && type === "nextGame") browse?.(1);
      if (type === "close" && !idle) close(target);
      if (type === "restart" && !idle) restart(target);
      if (type === "previous" || type === "next") {
        const n = type === "previous" ? -1 : 1;
        if (viewer) step(n);
        else
          choose(pool[(pool.indexOf(target) + n + pool.length) % pool.length]);
      }
    },
  });
  const pad = devices?.find((p) => p.index === device) ?? devices?.[0];
  const connected = listening && !!pad;
  const keyForPad = pad && calibrationKey(pad);
  const matched = useMemo(
    () =>
      keyForPad &&
      Object.keys(
        calibration?.key === keyForPad
          ? calibration.map
          : getCalibration(keyForPad),
      ).length > 0,
    [keyForPad, calibration],
  );
  // A partial calibration belongs to the device that started it.
  useLayoutEffect(
    () => setLearn(undefined),
    [pad?.index, pad?.id, pad?.mapping],
  );
  useLayoutEffect(() => {
    if (viewer || !idle || !connected) return;
    const card = document.querySelector<HTMLElement>(
      `article[data-id="${target.id}"]`,
    );
    if (!card) return;
    card.dataset.padTarget = "true";
    return () => {
      delete card.dataset.padTarget;
    };
  }, [target, viewer, idle, connected]);
  function calibrate(map: Calibration) {
    if (!pad) return;
    const key = calibrationKey(pad);
    setCalibration({ key, map });
    save(key, map);
    setLearn(undefined);
  }
  function accept(source?: string) {
    if (!learn || !pad) return;
    const { index, map } = learn;
    if (source && Object.values(map).includes(source)) {
      setLearn({
        ...learn,
        hint: "That input is in use. Try another or skip.",
      });
      return;
    }
    if (source && learnOrder[index] >= 16 && source.startsWith("b")) {
      setLearn({
        ...learn,
        hint: "Tilt the stick, or skip if your pad has none.",
      });
      return;
    }
    const next = source ? { ...map, [learnOrder[index]]: source } : map;
    if (index + 1 === learnOrder.length) calibrate(next);
    else setLearn({ index: index + 1, map: next });
  }
  function finish() {
    panel.current?.hidePopover();
    if (touch && connected) closeTouch();
    if (idle) launch(target);
    else view()?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        type="button"
        aria-label="Controller settings"
        aria-controls={id}
        title={"8BitDo & gamepad controls" + (connected ? " · Connected" : "")}
        aria-expanded={visible}
        className={"controller-toggle" + (connected ? " connected" : "")}
        popoverTarget={id}
      >
        <Gamepad2 size={18} />
        <span>Controller</span>
      </button>
      <div
        popover="auto"
        id={id}
        ref={panel}
        className="controller-panel"
        role="dialog"
        onPointerDown={(e) => e.stopPropagation()}
        aria-label="Game controller"
        onToggle={(e) => {
          const open = e.currentTarget.matches(":popover-open");
          setVisible(open);
          if (!open) setLearn(undefined);
        }}
      >
        {visible && (
          <>
            <div className="controller-head">
              <div>
                <small>8BitDo &amp; gamepads</small>
                <h3>{title(target)}</h3>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Close controller settings"
                popoverTarget={id}
                popoverTargetAction="hide"
              >
                <X size={18} />
              </button>
            </div>
            <div className="controller-body">
              <div className="pad-status">
                <span role="status" className={connected ? "connected" : ""}>
                  {!enabled
                    ? "Controller off"
                    : !devices
                      ? "Gamepad API unavailable"
                      : pad
                        ? (pad.layout ?? pad.id)
                        : "Connect a pad and press any button"}
                </span>
                <label>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => {
                      enable(e.target.checked);
                      save("enabled", e.target.checked);
                      setLearn(undefined);
                    }}
                  />{" "}
                  Enable
                </label>
              </div>
              {enabled && devices && devices.length > 1 && (
                <select
                  value={pad?.index}
                  aria-label="Choose controller"
                  onChange={(e) => {
                    sessionDevice = +e.target.value;
                    setDevice(sessionDevice);
                    setLearn(undefined);
                  }}
                >
                  {devices.map((d) => (
                    <option key={d.index} value={d.index}>
                      {d.index + 1} · {d.layout ?? d.id}
                    </option>
                  ))}
                </select>
              )}
              {touch && (
                <p className="pad-note">
                  Touch controls are on. Controller moves are paused.
                </p>
              )}
              {connected &&
                !matched &&
                !pad.layout &&
                pad.mapping !== "standard" && (
                  <p className="pad-note">
                    Custom layout detected. Use Match buttons to set up the
                    right stick and any mismatched buttons.
                  </p>
                )}
              {enabled && !devices && (
                <p className="pad-note">
                  Try an HTTPS tab in a browser with gamepad access. Keyboard
                  and touch controls still work.
                </p>
              )}
              <div className="pad-display">
                <div className="pad-visual">
                  <Diagram
                    sample={connected ? sample : empty()}
                    letters={letters}
                    learning={learn && learnOrder[learn.index]}
                  />
                  <label>
                    Button labels
                    <select
                      aria-label="Button labels"
                      value={letters}
                      onChange={(e) => {
                        setLetters(e.target.value);
                        save("labels", e.target.value);
                      }}
                    >
                      <option value="BAYX">B below · Nintendo</option>
                      <option value="ABXY">A below · Xbox</option>
                    </select>
                  </label>
                </div>
                {learn && pad ? (
                  <div className="pad-learning" aria-live="polite">
                    <small>
                      Match buttons · {learn.index + 1} / {learnOrder.length}
                    </small>
                    <strong>
                      {learnOrder[learn.index] >= 16 ? "Tilt" : "Press"}{" "}
                      {names[learnOrder[learn.index]].toLowerCase()}
                    </strong>
                    <p>
                      {learn.hint ??
                        "Release between steps. Skip controls your pad lacks."}
                    </p>
                    <div>
                      <button type="button" onClick={() => accept()}>
                        Skip
                      </button>
                      {learn.index > 0 && (
                        <button
                          type="button"
                          onClick={() => calibrate(learn.map)}
                        >
                          Finish
                        </button>
                      )}
                      <button type="button" onClick={() => setLearn(undefined)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pad-bindings">
                    {pool.length > 1 ? (
                      <select
                        aria-label="Controller target"
                        value={target.id}
                        onChange={(e) => select(e.target.value)}
                      >
                        {pool.map((g) => (
                          <option key={g.id} value={g.id}>
                            {label(g)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <strong>{label(target)}</strong>
                    )}
                    {preset.incomplete ? (
                      <p className="pad-note">
                        The saved script ends early. This result has no working
                        controls.
                      </p>
                    ) : (
                      <>
                        <div>
                          <kbd>D-pad / L stick</kbd>
                          {motion === "none"
                            ? "Move pointer"
                            : motion === preset.motion
                              ? preset.movement
                              : motionLabels[motion]}
                        </div>
                        {motion === "wheels" && (
                          <div>
                            <kbd>R stick</kbd>Right wheel
                          </div>
                        )}
                        {buttons.map(
                          ([code, name], i) =>
                            code && (
                              <div key={i}>
                                <kbd
                                  className={sample.buttons[i] ? "down" : ""}
                                >
                                  {letters[i]}
                                </kbd>
                                {name}
                                <small>
                                  {code.startsWith("#") ||
                                  keyName(code) === name
                                    ? ""
                                    : keyName(code)}
                                </small>
                              </div>
                            ),
                        )}
                        <div>
                          <kbd>R</kbd>Click / drag
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="pad-hints">
                <MousePointer2 size={17} />
                <p>
                  {motion !== "wheels" ? "Use the right stick or hold" : "Hold"}{" "}
                  <b>L</b> and steer to move the pointer. Hold <b>R</b> to drag
                  and <b>LT</b> for precision.
                </p>
              </div>
              <div className="pad-hints">
                <Gamepad2 size={17} />
                <p>
                  <b>Start</b> toggles this guide. Hold <b>Select</b> and press{" "}
                  {idle && (
                    <>
                      <b>{letters[0]}</b> to open this game,{" "}
                    </>
                  )}
                  <b>← / →</b> to switch {viewer ? "results" : "cards"},{" "}
                  <b>↓</b> for fullscreen
                  {!idle && (
                    <>
                      , <b>↑</b> to restart or <b>Start</b> to{" "}
                      {viewer ? "close" : "stop"}
                    </>
                  )}
                  {idle && browse && (
                    <>
                      {" "}
                      or <b>L / R</b> to browse games
                    </>
                  )}
                  .
                </p>
              </div>
              {!learn && (
                <details className="pad-settings">
                  <summary>
                    <SlidersHorizontal size={16} /> Customize controls{" "}
                    <ChevronRight size={16} />
                  </summary>
                  {!preset.incomplete && (
                    <div className="pad-edit">
                      <label>
                        Movement
                        <select
                          aria-label="Movement"
                          value={motion}
                          onChange={(e) =>
                            edit({
                              ...custom,
                              motion: e.target.value as Motion,
                            })
                          }
                        >
                          {motions.map((m) => (
                            <option key={m} value={m}>
                              {motionLabels[m as Motion]}
                            </option>
                          ))}
                        </select>
                      </label>
                      {buttons.map(([code], i) => (
                        <label key={i}>
                          {letters[i]} · {face[i]}
                          <select
                            aria-label={letters[i] + " · " + face[i]}
                            value={code}
                            onChange={(e) => {
                              const next = buttons.map((b) => b[0]);
                              next[i] = e.target.value;
                              edit({ ...custom, buttons: next });
                            }}
                          >
                            {preset.buttons[i]?.[0].startsWith("#") && (
                              <option value={preset.buttons[i][0]}>
                                {preset.buttons[i][1]}
                              </option>
                            )}
                            {keys.map((k) => (
                              <option key={k} value={k}>
                                {keyName(k)}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                      <button
                        type="button"
                        onClick={() => edit({})}
                        disabled={!adjusted}
                      >
                        <RotateCcw size={13} /> Reset game
                      </button>
                    </div>
                  )}
                  <label className="pad-zone">
                    Stick dead zone{" "}
                    <input
                      type="range"
                      value={zone}
                      min=".12"
                      max=".50"
                      step=".01"
                      onChange={(e) => {
                        setZone(+e.target.value);
                        save("zone", +e.target.value);
                      }}
                    />
                    {Math.round(zone * 100)}%
                  </label>
                  <div className="pad-calibrate">
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => setLearn({ index: 0, map: {} })}
                    >
                      Match buttons
                    </button>
                    <button
                      type="button"
                      disabled={!connected || !matched}
                      onClick={() => calibrate({})}
                    >
                      Reset device
                    </button>
                    {connected && matched && <small>Buttons matched</small>}
                  </div>
                </details>
              )}
            </div>
            <div className="controller-foot">
              <small>
                {memoryOnly
                  ? "Changes last for this tab."
                  : "Input stays in this browser."}{" "}
                {idle ? "" : "Testing sends no moves."}
              </small>
              <button type="button" onClick={finish}>
                {idle ? <Play size={14} /> : <Check size={16} />}
                {idle
                  ? preset.incomplete
                    ? "View original"
                    : "Open game"
                  : touch && connected
                    ? "Use controller"
                    : "Done"}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

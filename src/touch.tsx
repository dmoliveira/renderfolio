import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Settings2,
  X,
} from "lucide-react";

const choices = [
  "Space",
  "Enter",
  "ShiftLeft",
  ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (k) => "Key" + k),
];
function caption(code: string) {
  return code === "ShiftLeft" ? "Shift" : code.replace(/^Key/, "");
}
const directions = [
  ["ArrowUp", "KeyW", ArrowUp],
  ["ArrowLeft", "KeyA", ArrowLeft],
  ["ArrowDown", "KeyS", ArrowDown],
  ["ArrowRight", "KeyD", ArrowRight],
] as const;

// The controls target only the current viewer. Each contact owns a key until
// release so that movement and actions can be held at the same time.
export function TouchKeys({ identity }: { identity: string }) {
  const [letters, switchSet] = useState(false);
  const [actions, setActions] = useState(["KeyJ", "KeyE", "Space", "Enter"]);
  const [settings, configure] = useState(false);
  const pressed = useRef(
    new Map<
      number,
      { code: string; target: Window; button: HTMLButtonElement }
    >(),
  );
  function release(id: number) {
    const info = pressed.current.get(id);
    if (!info) return;
    pressed.current.delete(id);
    info.button.removeAttribute("data-down");
    if (!Array.from(pressed.current.values()).some((k) => k.code === info.code))
      info.target.postMessage({ renderfolioPad: info.code, down: false }, "*");
  }
  function releaseAll() {
    for (const id of [...pressed.current.keys()]) release(id);
  }
  useEffect(() => {
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", releaseAll);
    return () => {
      releaseAll();
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", releaseAll);
    };
  }, [identity]);
  function padKey(code: string, label: React.ReactNode) {
    return (
      <button
        key={code}
        type="button"
        className="pad-key"
        aria-label={"Send " + caption(code)}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          const button = e.currentTarget;
          const target = button
            .closest(".stage")
            ?.querySelector("iframe")?.contentWindow;
          if (!target) return;
          button.setPointerCapture(e.pointerId);
          const held = Array.from(pressed.current.values()).some(
            (k) => k.code === code,
          );
          pressed.current.set(e.pointerId, { code, target, button });
          button.setAttribute("data-down", "true");
          if (!held)
            target.postMessage({ renderfolioPad: code, down: true }, "*");
        }}
        onPointerCancel={(e) => release(e.pointerId)}
        onPointerUp={(e) => release(e.pointerId)}
        onLostPointerCapture={(e) => release(e.pointerId)}
        onClick={(e) => {
          if (e.detail !== 0) return;
          const win = e.currentTarget
            .closest(".stage")
            ?.querySelector("iframe")?.contentWindow;
          win?.postMessage({ renderfolioPad: code, down: true }, "*");
          win?.postMessage({ renderfolioPad: code, down: false }, "*");
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <div className="touchpad" role="group" aria-label="On-screen game controls">
      <div className="pad-arrows">
        {directions.map(([arrow, letter, Icon]) =>
          padKey(
            letters ? letter : arrow,
            letters ? caption(letter) : <Icon size={18} />,
          ),
        )}
      </div>
      <div className="pad-center">
        <button
          aria-label={letters ? "Use arrow keys" : "Use WASD keys"}
          onClick={() => {
            releaseAll();
            switchSet((v) => !v);
          }}
        >
          {letters ? "↑ ↓ ← →" : "WASD"}
        </button>
        <button
          aria-label="Change action keys"
          aria-pressed={settings}
          onClick={() => {
            releaseAll();
            configure(!settings);
          }}
        >
          {settings ? <X size={17} /> : <Settings2 size={17} />}
        </button>
      </div>
      <div className="pad-actions">
        {actions.map((code, i) =>
          settings ? (
            <select
              key={i}
              value={code}
              aria-label={"Action key " + (i + 1)}
              onChange={(e) => {
                const next = [...actions],
                  existing = next.indexOf(e.target.value);
                if (existing !== -1) next[existing] = next[i];
                next[i] = e.target.value;
                setActions(next);
              }}
            >
              {choices.map((c) => (
                <option key={c} value={c}>
                  {caption(c)}
                </option>
              ))}
            </select>
          ) : (
            padKey(code, caption(code))
          ),
        )}
      </div>
    </div>
  );
}

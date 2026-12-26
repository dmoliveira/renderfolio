import { useEffect, useState, useRef } from "react";

type Mode = "grid" | "viewer" | null;
function nativeMode(): Mode {
  const el = document.fullscreenElement;
  return el?.matches(".stage") ? "viewer" : el?.matches("main") ? "grid" : null;
}

// Native fullscreen can finish before the next React render or fullscreenchange
// event. Consult the actual top layer for keyboard and close actions.
export function useScreen() {
  const [screen, set] = useState<Mode>(null);
  const simulated = useRef<Mode>(null);
  const current = () => simulated.current ?? nativeMode();
  const clear = () => {
    simulated.current = null;
    set(nativeMode());
  };
  useEffect(() => {
    const sync = () => {
      simulated.current = null;
      set(nativeMode());
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function toggle(kind: Exclude<Mode, null>) {
    if (current() === kind) {
      if (!simulated.current && document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      clear();
      return;
    }
    const target = document.querySelector<HTMLElement>(
      kind === "viewer" ? ".stage" : "main",
    );
    if (!target) return;
    try {
      await target.requestFullscreen();
      clear();
    } catch {
      if (target.isConnected) {
        simulated.current = kind;
        set(kind);
      }
    }
  }
  return { screen, current, toggle, clear };
}

export const commands = [
  ["/ · ⌘/Ctrl K", "Find a prompt by name, number or keyword"],
  ["G", "Toggle GPT models in this layout"],
  ["Shift G", "Show GPT models in 2×2"],
  ["[ ]", "Previous or next prompt in the chosen list"],
  ["B", "Bookmark the current prompt on this device"],
  ["S", "Open or close split view for two static previews"],
  ["L", "Cycle layouts"],
  ["Q / Space", "Quick preview of the focused or first result"],
  ["P", "Play or stop the visible cards"],
  ["V", "Toggle a fixed 960 × 540 viewport for all grid cards"],
  ["R", "Restart the open result or all playing cards"],
  ["Shift R", "Restart a focused game or interactive tool"],
  ["1–9", "Open a visible card"],
  ["F", "Fullscreen the focused or first playable result"],
  ["Shift F", "Fullscreen the comparison grid"],
  ["← →", "Previous or next playable result"],
  ["X", "Close the result directly, even in fullscreen"],
  ["Esc", "Leave fullscreen or close the viewer"],
  ["?", "Show keyboard shortcuts"],
];

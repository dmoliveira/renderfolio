import { useEffect, useState } from "react";

// The fullscreen target stays mounted while React swaps the active scene.
export function useScreen() {
  const [screen, set] = useState<"grid" | "viewer" | null>(null);
  useEffect(() => {
    const sync = () =>
      set(
        document.fullscreenElement?.matches(".stage")
          ? "viewer"
          : document.fullscreenElement?.matches("main")
            ? "grid"
            : null,
      );
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function toggle(kind: "grid" | "viewer") {
    if (screen === kind) {
      if (document.fullscreenElement) await document.exitFullscreen();
      else set(null);
      return;
    }
    const target = document.querySelector<HTMLElement>(
      kind === "viewer" ? ".stage" : "main",
    );
    if (!target) return;
    try {
      await target.requestFullscreen();
    } catch {
      set(kind);
    }
  }
  return { screen, toggle, clear: () => set(null) };
}

export const commands = [
  ["/", "Find a prompt by name, number or keyword"],
  ["G", "Toggle GPT models in this layout"],
  ["Shift G", "Show GPT models in 2×2"],
  ["[ ]", "Previous or next prompt in this group"],
  ["L", "Cycle layouts"],
  ["V", "Toggle a fixed 960 × 540 viewport for all grid cards"],
  ["R", "Restart all playing cards when focus is outside a render"],
  ["1–9", "Open a visible card"],
  ["F", "Fullscreen the focused or first playable result"],
  ["Shift F", "Fullscreen the comparison grid"],
  ["← →", "Previous or next playable result"],
  ["X", "Close the result directly, even in fullscreen"],
  ["Esc", "Leave fullscreen or close the viewer"],
  ["?", "Show keyboard shortcuts"],
];

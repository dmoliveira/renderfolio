import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Dices,
  Gamepad2,
  Layers3,
  PlayCircle,
  Rows3,
  X,
} from "lucide-react";
import { usePanelPosition } from "./appearance";
import type { Prompt } from "./types";

const choices = [
  ["", "Current group", Rows3],
  ["ready", "With results", PlayCircle],
  ["games", "Games with results", Gamepad2],
  ["complete", "All four verified", Layers3],
  ["saved", "Saved prompts", Bookmark],
] as const;
export type PromptGroups = Record<(typeof choices)[number][0], Prompt[]>;

export function PromptNav({
  groups,
  active,
  prompt,
  choose,
  move,
}: {
  groups: PromptGroups;
  active: keyof PromptGroups;
  prompt: Prompt;
  choose: (next: Prompt, scope: keyof PromptGroups) => void;
  move: (delta: number) => void;
}) {
  const { trigger, panel } = usePanelPosition();
  const rows = groups[active];
  const index = rows.indexOf(prompt);
  const current = choices.find(([id]) => id === active)!;
  const ScopeIcon = current[2];
  const surprise = (active ? rows : groups.complete).filter(
    (p) => p !== prompt,
  );
  const select = (next: Prompt, scope: keyof PromptGroups) => {
    panel.current?.hidePopover();
    choose(next, scope);
  };
  return (
    <div className="prompt-nav" role="group" aria-label="Prompt navigation">
      <button
        aria-label="Previous prompt"
        title="Previous prompt ["
        disabled={rows.length < 2}
        onClick={() => move(-1)}
      >
        <ChevronLeft size={17} />
      </button>
      <button
        ref={trigger}
        className="scope-toggle"
        popoverTarget="prompt-scope"
        aria-label="Browse prompts"
        title={current[1] + " · Change which prompts to browse"}
      >
        {active && <ScopeIcon size={14} />}
        <small aria-live="polite">
          {index + 1} / {rows.length}
        </small>
        <ChevronDown size={13} />
      </button>
      <button
        aria-label="Next prompt"
        title="Next prompt ]"
        disabled={rows.length < 2}
        onClick={() => move(1)}
      >
        <ChevronRight size={17} />
      </button>
      <div
        ref={panel}
        id="prompt-scope"
        popover="auto"
        className="floating-panel browse-panel"
        role="group"
        aria-label="Browse prompts by"
      >
        <div className="pop-title">
          <strong>Browse prompts</strong>
          <button
            popoverTarget="prompt-scope"
            popoverTargetAction="hide"
            aria-label="Close browsing options"
          >
            <X size={16} />
          </button>
        </div>
        {choices.map(([id, title, Icon]) => {
          const set = groups[id];
          return (
            <button
              key={id}
              className="browse-choice"
              aria-pressed={active === id}
              disabled={!set.length}
              onClick={() => select(set.includes(prompt) ? prompt : set[0], id)}
            >
              <Icon size={16} />
              {title}
              {active === id && <Check size={14} />}
              <small>{set.length}</small>
            </button>
          );
        })}
        {!!surprise.length && (
          <button
            className="browse-choice surprise"
            onClick={() =>
              select(
                surprise[Math.floor(Math.random() * surprise.length)],
                active || "complete",
              )
            }
          >
            <Dices size={17} />
            {active ? "Surprise me" : "Random complete set"}
          </button>
        )}
        <small>
          Use the arrows or [ and ] to move through the selected list.
        </small>
      </div>
    </div>
  );
}

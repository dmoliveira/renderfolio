import { Fragment, useId, useState, type ReactNode } from "react";
import {
  Atom,
  AudioLines,
  Binary,
  Box,
  Boxes,
  Check,
  ChevronDown,
  Code2,
  Gamepad2,
  Globe2,
  Images,
  Joystick,
  Landmark,
  Layers3,
  Lightbulb,
  Monitor,
  Network,
  Palette,
  Search,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { usePanelPosition } from "./appearance";

type Area = [name: string, label: string, icon: LucideIcon, accent: string];
const sections: [string, Area[]][] = [
  [
    "Worlds & simulation",
    [
      ["3D worlds", "3D worlds", Globe2, "#8cd8e7"],
      ["3D objects and materials", "Objects & materials", Boxes, "#99b7f9"],
      ["Physical simulation", "Physical simulation", Atom, "#70dfc7"],
      ["3D scenes", "Original 3D scenes", Box, "#a9acfe"],
    ],
  ],
  [
    "Games & interaction",
    [
      ["Games and interactive systems", "Games", Gamepad2, "#ffae80"],
      ["Games", "Original games", Joystick, "#ffaa84"],
      [
        "Image editing and asset handling",
        "Images & sprites",
        Images,
        "#b4a0fa",
      ],
    ],
  ],
  [
    "Art & sound",
    [
      ["Visual art and motion", "Art & motion", Palette, "#fb92bf"],
      ["Art", "Famous places", Landmark, "#eb95bf"],
      ["Audio and music", "Audio & music", AudioLines, "#e9a3db"],
    ],
  ],
  [
    "Applications & reasoning",
    [
      ["Visual applications", "Visual applications", Monitor, "#96d5ff"],
      [
        "Diagrams and data visualization",
        "Diagrams & data",
        Network,
        "#d6afff",
      ],
      ["Reasoning and problem solving", "Reasoning", Binary, "#ffd483"],
      ["Software engineering", "Software engineering", Code2, "#a7caf8"],
    ],
  ],
  [
    "Cross-disciplinary",
    [
      ["Creative challenges", "Creative challenges", Lightbulb, "#d996f9"],
      ["Grand Challenges", "Grand challenges", Sparkles, "#ffce74"],
    ],
  ],
];
const areas = new Map(
  sections.flatMap(([section, rows]) =>
    rows.map(
      ([name, label, Icon, color]) =>
        [name, { section, label, Icon, color }] as const,
    ),
  ),
);
export function areaInfo(name: string) {
  return (
    areas.get(name) ?? {
      section: "Other areas",
      label: name,
      Icon: Layers3,
      color: "currentColor",
    }
  );
}
export function orderedAreas(values: string[]) {
  const available = new Set(values);
  return [...areas.keys()]
    .filter((name) => available.has(name))
    .concat(
      [...available]
        .filter((name) => !areas.has(name))
        .sort((a, b) => a.localeCompare(b)),
    );
}
export function Glyph({ area, size = 16 }: { area: string; size?: number }) {
  const { Icon, color } = areaInfo(area);
  return <Icon size={size} color={color} aria-hidden="true" />;
}
type Choice = {
  value: string;
  label: string;
  section?: string;
  icon?: ReactNode;
  count?: number;
};
export function areaOptions(
  classes: string[],
  counts: Map<string, number>,
): Choice[] {
  return classes.map((value) => ({
    value,
    label: areaInfo(value).label,
    section: areaInfo(value).section,
    icon: <Glyph area={value} />,
    count: counts.get(value),
  }));
}
export function CatalogPicker({
  label,
  value,
  choices,
  choose,
  icon,
  caption,
}: {
  label: string;
  value: string;
  choices: Choice[];
  choose: (value: string) => void;
  icon: ReactNode;
  caption?: string;
}) {
  const id = useId();
  const { trigger, panel } = usePanelPosition();
  const [query, search] = useState("");
  const current = choices.find((c) => c.value === value);
  const visible = choices.filter((c) =>
    [c.label, c.value, c.section]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function close() {
    panel.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        type="button"
        className="catalog-trigger"
        ref={trigger}
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-label={label + ": " + (current?.label ?? value)}
        title={label}
      >
        {caption ? icon : (current?.icon ?? icon)}
        <span>{caption ?? current?.label ?? value}</span>
        <ChevronDown size={13} />
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="dialog"
        aria-label={label}
        className="floating-panel catalog-picker"
        onToggle={(e) => {
          if (e.newState === "closed") {
            search("");
            return;
          }
          const el = e.currentTarget;
          (
            el.querySelector<HTMLInputElement>("input") ??
            el.querySelector<HTMLButtonElement>("button[aria-pressed=true]") ??
            el.querySelector("button")
          )?.focus({ preventScroll: true });
        }}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            close();
            return;
          }
          const typing = e.target instanceof HTMLInputElement;
          const buttons = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>(
              ".catalog-option",
            ),
          );
          if (!buttons.length) return;
          const index = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          if (typing && e.key === "Enter") {
            e.preventDefault();
            buttons[0].click();
            return;
          }
          let next: number;
          if (e.key === "ArrowDown") next = (index + 1) % buttons.length;
          else if (e.key === "ArrowUp")
            next = index <= 0 ? buttons.length - 1 : index - 1;
          else if (!typing && e.key === "Home") next = 0;
          else if (!typing && e.key === "End") next = buttons.length - 1;
          else return;
          e.preventDefault();
          buttons[next].focus();
        }}
      >
        <div className="catalog-picker-head">
          <strong>{label}</strong>
          <button type="button" onClick={close} aria-label={"Close " + label}>
            <X size={16} />
          </button>
        </div>
        {choices.length >= 8 && (
          <label className="catalog-search">
            <Search size={15} />
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              aria-label={"Search " + label}
              placeholder="Filter options…"
            />
          </label>
        )}
        <div className="catalog-options">
          {visible.map((c, i) => (
            <Fragment key={c.value}>
              {c.section && visible[i - 1]?.section !== c.section && (
                <div className="catalog-section">{c.section}</div>
              )}
              <button
                type="button"
                className="catalog-option"
                aria-label={c.label}
                aria-pressed={value === c.value}
                onClick={() => {
                  close();
                  choose(c.value);
                }}
              >
                {c.icon ?? icon}
                <span>{c.label}</span>
                {c.count !== undefined && <small>{c.count}</small>}
                {value === c.value && <Check size={15} />}
              </button>
            </Fragment>
          ))}
          {!visible.length && <p role="status">No matching options</p>}
        </div>
      </div>
    </>
  );
}

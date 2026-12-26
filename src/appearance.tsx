import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  BookOpen,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  Columns2,
  Compass,
  GalleryHorizontalEnd,
  History,
  Images,
  Monitor,
  MoonStar,
  Orbit,
  PanelsTopLeft,
  SquareActivity,
  Sun,
  Waves,
  X,
  Flower2,
  type LucideIcon,
} from "lucide-react";

const palettes = [
  { name: "Night", icon: MoonStar, ink: "#bcfa82", base: "#111416" },
  { name: "Day", icon: Sun, ink: "#186147", base: "#fcfcf6" },
  { name: "Tide", icon: Waves, ink: "#60e9e3", base: "#081e2a" },
  { name: "Bloom", icon: Flower2, ink: "#873768", base: "#ffeff4" },
];
const tabs: Record<string, LucideIcon> = {
  Compare: Columns2,
  Explore: Compass,
  Prompts: BookOpen,
  Models: Orbit,
  Statistics: ChartNoAxesColumn,
  History,
  Progress: SquareActivity,
};
export function TabIcon({ name }: { name: string }) {
  const Symbol = tabs[name] ?? PanelsTopLeft;
  return <Symbol size={16} aria-hidden="true" />;
}

function save(name: string, value: string) {
  try {
    localStorage.setItem("rf." + name, value);
  } catch {
    /* Optional in private browsing. */
  }
}
export function Appearance() {
  const root = document.documentElement;
  const [choice, select] = useState(root.dataset.choice || "night");
  const [plain, minimal] = useState(root.dataset.art === "off");
  const [reduced, reduce] = useState(root.dataset.motion === "off");
  const [systemDay, updateDay] = useState(
    matchMedia("(prefers-color-scheme:light)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme:light)");
    const changed = () => updateDay(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  const theme = choice === "system" ? (systemDay ? "day" : "night") : choice;
  const color =
    palettes.find((p) => p.name.toLowerCase() === theme) ?? palettes[0];
  const Icon = color.icon;
  useEffect(() => {
    root.dataset.palette = theme;
    root.dataset.choice = choice;
    root.dataset.art = plain ? "off" : "on";
    root.dataset.motion = reduced ? "off" : "on";
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute("content", color.base);
    save("theme", choice);
    save("art", root.dataset.art);
    save("motion", root.dataset.motion);
  }, [theme, choice, color, reduced, plain]);
  return (
    <>
      <button
        aria-label="Appearance"
        title="Appearance"
        className="palette-switch"
        popoverTarget="appearance-picker"
      >
        <Icon size={18} />
        <ChevronDown size={12} />
      </button>
      <div
        popover="auto"
        id="appearance-picker"
        className="floating-panel palettes"
        role="group"
        aria-label="Appearance settings"
      >
        <div className="pop-title">
          <strong>Appearance</strong>
          <button
            popoverTarget="appearance-picker"
            popoverTargetAction="hide"
            aria-label="Close appearance"
          >
            <X size={16} />
          </button>
        </div>
        <div className="swatch-grid">
          {palettes.map((p) => {
            const key = p.name.toLowerCase();
            return (
              <button
                key={key}
                aria-label={p.name}
                aria-pressed={choice === key}
                onClick={() => select(key)}
                style={
                  {
                    "--swatch-ink": p.ink,
                    "--swatch-base": p.base,
                  } as CSSProperties
                }
              >
                <div
                  className="swatch-art"
                  style={{ backgroundImage: "url(./art/" + key + ".webp)" }}
                  aria-hidden="true"
                />
                <span>
                  <p.icon size={16} />
                  {p.name}
                  {choice === key && <Check size={16} />}
                </span>
              </button>
            );
          })}
        </div>
        <label>
          <Monitor size={16} /> Follow device theme{" "}
          <input
            type="checkbox"
            checked={choice === "system"}
            onChange={(e) => select(e.target.checked ? "system" : theme)}
          />
        </label>
        <label>
          <Images size={16} /> Show illustrations{" "}
          <input
            type="checkbox"
            checked={!plain}
            onChange={(e) => minimal(!e.target.checked)}
          />
        </label>
        <label>
          <GalleryHorizontalEnd size={16} /> Reduce motion{" "}
          <input
            type="checkbox"
            checked={reduced}
            onChange={(e) => reduce(e.target.checked)}
          />
        </label>
        <small>
          Preferences stay on this device and leave each experiment unchanged.
        </small>
      </div>
    </>
  );
}

export const layouts = [
  "1×1",
  "2×1",
  "1×2",
  "2×2",
  "3×2",
  "2×3",
  "3×3",
  "4×1",
  "4×2",
];
export function GridGlyph({
  layout,
  size = 22,
}: {
  layout: string;
  size?: number;
}) {
  const w = Number(layout[0]),
    h = Number(layout[2]);
  const dx = 32 / w,
    dy = 24 / h;
  return (
    <svg
      viewBox="0 0 32 24"
      width={size}
      height={size * 0.75}
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
    >
      {Array.from({ length: w * h }, (_, i) => (
        <rect
          key={i}
          x={1 + (i % w) * dx}
          y={1 + Math.floor(i / w) * dy}
          width={dx - 2}
          height={dy - 2}
          rx={1.25}
        />
      ))}
    </svg>
  );
}
export function usePanelPosition() {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const position = () => {
      if (!el.matches(":popover-open")) return;
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const maxTop = innerHeight - el.offsetHeight - 10;
      const top =
        rect.bottom + 8 <= maxTop
          ? rect.bottom + 8
          : Math.max(10, Math.min(maxTop, rect.top - 8 - el.offsetHeight));
      el.style.top = top + "px";
      el.style.left =
        Math.max(
          10,
          Math.min(innerWidth - el.offsetWidth - 10, rect.left - 12),
        ) + "px";
    };
    el.addEventListener("toggle", position);
    addEventListener("resize", position);
    document.addEventListener("scroll", position, true);
    return () => {
      el.removeEventListener("toggle", position);
      removeEventListener("resize", position);
      document.removeEventListener("scroll", position, true);
    };
  }, []);
  return { trigger, panel };
}

export function LayoutChooser({
  layout,
  choose,
  fixed,
  viewport,
}: {
  layout: string;
  choose: (s: string) => void;
  fixed: boolean;
  viewport: () => void;
}) {
  const { trigger, panel } = usePanelPosition();
  return (
    <>
      <span className="layout layout-control">
        <button
          ref={trigger}
          title="Choose layout visually (L to cycle)"
          aria-label="Choose layout visually"
          popoverTarget="layout-picker"
        >
          <GridGlyph layout={layout} size={19} />
        </button>
        <select
          aria-label="Grid"
          value={layout}
          onChange={(e) => {
            e.currentTarget.blur();
            choose(e.target.value);
          }}
        >
          {layouts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </span>
      <div
        ref={panel}
        className="floating-panel layouts-panel"
        id="layout-picker"
        popover="auto"
        role="group"
        aria-label="Comparison layouts"
      >
        <div className="pop-title">
          <strong>Layout</strong>
          <kbd>L</kbd>
          <button
            popoverTarget="layout-picker"
            popoverTargetAction="hide"
            aria-label="Close layouts"
          >
            <X size={16} />
          </button>
        </div>
        <div className="layout-options">
          {layouts.map((l) => (
            <button
              key={l}
              aria-pressed={l === layout}
              aria-label={"Use " + l + " layout"}
              onClick={() => {
                panel.current?.hidePopover();
                choose(l);
              }}
            >
              <GridGlyph layout={l} size={34} />
              {l}
            </button>
          ))}
        </div>
        <label>
          <Monitor size={15} /> Fixed 960 × 540{" "}
          <input type="checkbox" checked={fixed} onChange={viewport} />
        </label>
        <small>
          Columns × rows. Phones stack cards to fit. Fullscreen keeps the
          selected grid.
        </small>
      </div>
    </>
  );
}

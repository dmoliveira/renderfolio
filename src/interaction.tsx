import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Maximize2,
  Play,
  X,
} from "lucide-react";
import type { Run } from "./types";

export function useSwipe(change: (delta: number) => void) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target as HTMLElement).closest("button, select, input, a")
      )
        return;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;
      start.current = null;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.45)
        change(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      start.current = null;
    },
  };
}

// The URL stores one page of anonymous positions. No identity leaks in blind mode.
export function arrangement(rows: Run[], encoded: string, size: number) {
  const [p, list = "", ...extra] = encoded.split("-");
  const order = list.split(".").map(Number);
  const offset = (Number(p) - 1) * size;
  const base = rows.slice(offset, offset + size);
  if (
    extra.length ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !base.length ||
    order.length !== base.length ||
    new Set(order).size !== order.length ||
    !order.every((i) => Number.isInteger(i) && i >= 1 && i <= base.length)
  )
    return rows;
  const result = rows.slice();
  result.splice(offset, base.length, ...order.map((i) => base[i - 1]));
  return result;
}
type Point = {
  x: number;
  y: number;
  from: number;
  id: number;
  moving: boolean;
};
const reduced = () =>
  document.documentElement.dataset.motion === "off" ||
  matchMedia("(prefers-reduced-motion:reduce)").matches;
const rects = () =>
  new Map(
    [...document.querySelectorAll<HTMLElement>(".grid article[data-id]")].map(
      (el) => [el, el.getBoundingClientRect()],
    ),
  );
export function useMoveCards(
  rows: Run[],
  commit: (a: number, b: number) => void,
  key: string,
) {
  const [armed, arm] = useState(-1);
  const [hover, aim] = useState(-1);
  const [grabbing, grab] = useState(-1);
  const [announcement, announce] = useState("");
  const moving = useRef<Point | null>(null);
  const before = useRef<ReturnType<typeof rects> | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const skipClick = useRef(false);
  const cancel = () => {
    moving.current = null;
    grab(-1);
    aim(-1);
    arm(-1);
  };
  useLayoutEffect(() => {
    cancel();
    announce("");
  }, [key]);
  useLayoutEffect(() => {
    if (!before.current) return;
    if (!reduced())
      for (const [node, old] of before.current) {
        if (!node.isConnected) continue;
        const current = node.getBoundingClientRect();
        const x = old.left - current.left,
          y = old.top - current.top;
        if (Math.abs(x) + Math.abs(y) > 2)
          node.animate(
            [
              { transform: "translate(" + x + "px," + y + "px)" },
              { transform: "translate(0,0)" },
            ],
            { duration: 230, easing: "cubic-bezier(.16,.8,.18,1)" },
          );
      }
    before.current = null;
  });
  const swap = (a: number, b: number) => {
    cancel();
    if (a === b || !rows[a] || !rows[b]) return;
    before.current = rects();
    commit(a, b);
    announce("Swapped positions " + (a + 1) + " and " + (b + 1));
  };
  const at = (x: number, y: number) => {
    const el = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>(".grid article");
    return el ? Number(el.dataset.slot) : -1;
  };
  useEffect(() => {
    if (grabbing < 0) return;
    let frame = 0;
    function autoScroll() {
      const p = moving.current;
      if (!p) return;
      const direction = p.y < 65 ? -1 : p.y > innerHeight - 65 ? 1 : 0;
      if (direction) {
        (document.querySelector("main.wide-grid") ?? window).scrollBy(
          0,
          direction * 12,
        );
        aim(at(p.x, p.y));
      }
      frame = requestAnimationFrame(autoScroll);
    }
    frame = requestAnimationFrame(autoScroll);
    return () => cancelAnimationFrame(frame);
  }, [grabbing]);
  const grip = (slot: number) =>
    rows.length < 2 ? null : (
      <button
        className="grip"
        aria-label={"Move card " + (slot + 1)}
        aria-pressed={armed === slot}
        title="Drag to swap, or select two handles"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          skipClick.current = false;
          moving.current = {
            x: e.clientX,
            y: e.clientY,
            from: slot,
            id: e.pointerId,
            moving: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = moving.current;
          if (!p || p.id !== e.pointerId) return;
          if (!p.moving && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6)
            return;
          if (!p.moving) {
            grab(slot);
            arm(-1);
            p.moving = true;
          }
          p.x = e.clientX;
          p.y = e.clientY;
          if (ghost.current)
            ghost.current.style.transform =
              "translate3d(" + (p.x + 10) + "px," + (p.y + 10) + "px,0)";
          aim(at(p.x, p.y));
        }}
        onPointerUp={(e) => {
          const p = moving.current;
          if (!p || p.id !== e.pointerId) return;
          moving.current = null;
          if (p.moving) {
            skipClick.current = true;
            swap(p.from, at(e.clientX, e.clientY));
          }
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={() => {
          if (moving.current) cancel();
        }}
        onClick={(e) => {
          if (skipClick.current && e.detail) {
            skipClick.current = false;
            return;
          }
          if (armed === -1) arm(slot);
          else swap(armed, slot);
        }}
        onKeyDown={(e) => {
          if (
            e.key !== "ArrowLeft" &&
            e.key !== "ArrowRight" &&
            e.key !== "ArrowUp" &&
            e.key !== "ArrowDown"
          )
            return;
          e.preventDefault();
          e.stopPropagation();
          const count = getComputedStyle(
            e.currentTarget.closest(".grid")!,
          ).gridTemplateColumns.split(" ").length;
          const d =
            (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) *
            (e.key === "ArrowUp" || e.key === "ArrowDown" ? count : 1);
          if (slot + d >= 0 && slot + d < rows.length) swap(slot, slot + d);
        }}
      >
        <GripVertical size={17} />
      </button>
    );
  return {
    active: armed >= 0 || grabbing >= 0,
    cancel,
    grip,
    className: (slot: number) =>
      slot === grabbing || slot === armed
        ? "picked"
        : hover === slot
          ? "drop-here"
          : "",
    overlay: (
      <>
        <div aria-live="polite" className="visually-hidden">
          {announcement}
        </div>
        {armed >= 0 && (
          <div className="swap-tip" role="status">
            Select another handle to swap with {armed + 1}
            <button aria-label="Cancel swap" onClick={cancel}>
              <X size={15} />
            </button>
          </div>
        )}
        <div
          ref={ghost}
          className="drag-ghost"
          hidden={grabbing < 0}
          aria-hidden="true"
        >
          {grabbing >= 0 && rows[grabbing] && (
            <>
              <GripVertical size={15} /> Card {grabbing + 1}
            </>
          )}
        </div>
      </>
    ),
  };
}

type PreviewProps = {
  rows: Run[];
  initial: Run;
  blind: boolean;
  label: (r: Run) => string;
  close: () => void;
  launch: (r: Run, full: boolean) => void;
};
export function QuickPreview({
  rows,
  initial,
  blind,
  label,
  close,
  launch,
}: PreviewProps) {
  const [index, set] = useState(Math.max(0, rows.indexOf(initial)));
  const run = rows[index] ?? initial;
  const step = (d: number) => set((i) => (i + rows.length + d) % rows.length);
  const swipe = useSwipe(step);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  const repeated = rows.some(
    (other) =>
      other !== run && other.model === run.model && other.prompt === run.prompt,
  );
  const name = blind
    ? "Result " + (index + 1)
    : run.model +
      (repeated ? " · " + (run.variant ?? "Run " + run.iteration) : "");
  return (
    <dialog
      ref={dialog}
      className="quick-preview"
      aria-label="Quick preview"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        const k = e.key.toLowerCase();
        if (k === "arrowright" || k === "arrowleft")
          step(k === "arrowright" ? 1 : -1);
        else if (k === "x" || k === " " || k === "q") close();
        else if (k === "f") launch(run, true);
        else if (k === "p") launch(run, false);
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="pop-title">
        <div>
          <small>
            Quick preview · {index + 1} / {rows.length}
          </small>
          <h2 aria-live="polite">{label(run)}</h2>
        </div>
        <button aria-label="Close preview" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div {...swipe} className="peek-image">
        <img
          key={run.id}
          alt={label(run) + " preview"}
          src={"./runs/" + run.id + "/preview.jpg"}
          draggable="false"
        />
        {rows.length > 1 && (
          <>
            <button aria-label="Previous preview" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label="Next preview" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div className="peek-tools">
        <strong>{name}</strong>
        <button
          onClick={() => launch(run, true)}
          aria-label="Fullscreen preview"
        >
          <Maximize2 size={17} />
          <kbd>F</kbd>
        </button>
        <button className="play" onClick={() => launch(run, false)}>
          <Play size={14} fill="currentColor" /> Play result
        </button>
      </div>
    </dialog>
  );
}

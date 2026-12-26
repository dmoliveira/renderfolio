import { ArrowLeftRight, ChevronsLeftRight, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Run } from "./types";

// Compare the same archived stills used for the grid. Never start a live
// experiment just to inspect differences between two captures.
export function SplitView({
  rows,
  first,
  blind,
  title,
  close,
}: {
  rows: Run[];
  first: number;
  blind: boolean;
  title: string;
  close: () => void;
}) {
  const [pair, setPair] = useState([first, (first + 1) % rows.length]);
  const [position, setPosition] = useState(50);
  const [error, setError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    slider.current?.focus({ preventScroll: true });
    return () => d.close();
  }, []);
  const name = (i: number) => {
    if (blind) return "Result " + (i + 1);
    const r = rows[i];
    return (
      r.model +
      (rows.some((other) => other !== r && other.model === r.model)
        ? " · " + (r.variant ?? "Run " + r.iteration)
        : "")
    );
  };
  const choice = (side: number) => {
    const label = side ? "Right" : "Left";
    return (
      <label>
        <span>{label}</span>
        <select
          aria-label={label + " preview"}
          value={pair[side]}
          onChange={(e) => {
            const value = Number(e.target.value);
            const other =
              pair[1 - side] === value ? pair[side] : pair[1 - side];
            setPair(side ? [other, value] : [value, other]);
            setError(false);
          }}
        >
          {rows.map((r, i) => (
            <option key={r.id} value={i}>
              {name(i)}
            </option>
          ))}
        </select>
      </label>
    );
  };
  function move(e: PointerEvent<HTMLInputElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    setPosition(
      Math.min(
        100,
        Math.max(
          0,
          Math.round((100 * (e.clientX - bounds.left)) / bounds.width),
        ),
      ),
    );
  }
  return (
    <dialog
      ref={dialog}
      className="split-view"
      aria-label="Split view"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.target instanceof HTMLSelectElement
        )
          return;
        if (["s", "x"].includes(e.key.toLowerCase())) {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="pop-title">
        <div>
          <small>Split view · Static previews</small>
          <h2>{title}</h2>
        </div>
        <button aria-label="Close split view" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="split-options">
        {choice(0)}
        <button
          aria-label="Swap previews"
          title="Swap sides"
          onClick={() => setPair([pair[1], pair[0]])}
        >
          <ArrowLeftRight size={17} />
        </button>
        {choice(1)}
      </div>
      <div
        className="split-image"
        style={{ "--split": position + "%" } as React.CSSProperties}
      >
        {pair.map((index, i) => (
          <img
            key={rows[index].id}
            draggable={false}
            onError={() => setError(true)}
            className={i === 0 ? "left-image" : ""}
            src={"./runs/" + rows[index].id + "/preview.jpg"}
            alt={name(index) + " preview"}
          />
        ))}
        <span aria-hidden="true">
          <ChevronsLeftRight size={20} />
        </span>
        <input
          type="range"
          ref={slider}
          min={0}
          max={100}
          value={position}
          aria-label="Preview divider"
          aria-valuetext={position + "% left, " + (100 - position) + "% right"}
          onChange={(e) => setPosition(e.target.valueAsNumber)}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.focus({ preventScroll: true });
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
          }}
        />
        {error && (
          <div role="alert">Preview unavailable. Choose another result.</div>
        )}
      </div>
      <div className="split-help">
        <small>Drag the divider or use ← and → to compare.</small>
        <button
          onClick={() => {
            setPosition(50);
            slider.current?.focus();
          }}
          aria-label="Center divider"
        >
          <RotateCcw size={15} /> Center
        </button>
      </div>
    </dialog>
  );
}

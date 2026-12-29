import React, { useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ExternalLink,
} from "lucide-react";
import type { Prompt } from "./types";
import { referenceRegions, startingRegion } from "./image-regions.js";
import "./image-inspector.css";

export function ImageInspector({ prompt }: { prompt: Prompt }) {
  const [selected, select] = useState(startingRegion(prompt.id));
  const [zoom, setZoom] = useState(0);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [failed, setFailed] = useState(false);
  const [markers, mark] = useState(false);
  const [activeMark, focusMark] = useState(-1);
  const [space, setSpace] = useState([0, 0]);
  const [point, pointAt] = useState("");
  const holder = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const url = "./" + prompt.asset;
  const [iw, ih] = size ?? [1, 1];
  const regions = referenceRegions(prompt, iw, ih);
  const area = regions.find((r) => r.name === selected) ?? regions[0];
  const { x, y, w, h, marks, printed, names } = area;
  const target = markers && marks ? marks[activeMark] : undefined;
  const labelHeight = markers && marks ? 27 : 0;
  const scale =
    zoom || Math.min(space[0] / w, Math.max(0, space[1] - labelHeight) / h);
  useLayoutEffect(() => {
    const el = holder.current!;
    const update = () =>
      setSpace([el.clientWidth, Math.min(innerHeight * 0.52, 440)]);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    update();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  useLayoutEffect(() => {
    const el = scroll.current!;
    el.scrollLeft = target
      ? (target[0] - x) * scale - el.clientWidth / 2
      : (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = target
      ? (target[1] - y) * scale - el.clientHeight / 2
      : (el.scrollHeight - el.clientHeight) / 2;
    pointAt("");
  }, [area.name, scale, space[0], space[1], target?.[0], target?.[1]]);
  function locate(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const a = Math.floor(((e.clientX - r.left) * w) / r.width);
    const b = Math.floor(((e.clientY - r.top) * h) / r.height);
    pointAt(
      a >= 0 && b >= 0 && a < w && b < h
        ? "x " + (x + a) + " · y " + (y + b)
        : "",
    );
  }
  return (
    <section
      className="image-inspector"
      ref={holder}
      aria-label="Reference image"
    >
      <div className="image-tools">
        {size && regions.length > 1 ? (
          <select
            aria-label="Image region"
            value={area.name}
            onChange={(e) => {
              focusMark(-1);
              select(e.target.value);
              setZoom(0);
            }}
          >
            {regions.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
                {r.marks
                  ? " · " + r.marks.length + (r.names ? " items" : " poses")
                  : ""}
              </option>
            ))}
          </select>
        ) : (
          <span>{prompt.asset?.split("/").pop()}</span>
        )}
        <div role="group" aria-label="Image zoom">
          {[0, 1, 2, 4].map((level) => (
            <button
              key={level}
              aria-pressed={zoom === level}
              title={
                level === 0
                  ? "Fit image"
                  : level === 1
                    ? "Native size"
                    : level + "× magnification"
              }
              onClick={() => setZoom(level)}
            >
              {level === 0 ? "Fit" : level === 1 ? "1:1" : level + "×"}
            </button>
          ))}
        </div>
        {marks && (
          <button
            className="image-markers"
            onClick={() => mark((v) => !v)}
            aria-pressed={markers}
            title="Number the reference points below the artwork"
          >
            <Crosshair size={15} /> Markers
          </button>
        )}
        <a
          className="tag"
          href={url}
          aria-label="Open full resolution image in a new tab"
          target="_blank"
          rel="noreferrer"
          title="Open original"
        >
          <ExternalLink size={15} />
        </a>
      </div>
      <div
        ref={scroll}
        className="image-window"
        tabIndex={0}
        role="region"
        aria-label="Source pixels. Use arrow keys or drag to pan when enlarged."
        style={{
          height: size
            ? Math.max(
                118,
                Math.min(space[1], Math.ceil(h * scale) + labelHeight),
              )
            : 130,
        }}
        data-pan={
          w * scale > space[0] + 1 || h * scale + labelHeight > space[1] + 1
        }
        onPointerDown={(e) => {
          const el = e.currentTarget;
          if (
            e.button !== 0 ||
            e.pointerType === "touch" ||
            el.dataset.pan !== "true"
          )
            return;
          if (
            e.clientX - el.getBoundingClientRect().left > el.clientWidth ||
            e.clientY - el.getBoundingClientRect().top > el.clientHeight
          )
            return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: el.scrollLeft,
            top: el.scrollTop,
          };
          el.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId))
            return;
          const start = drag.current;
          e.currentTarget.scrollTo(
            start.left + start.x - e.clientX,
            start.top + start.y - e.clientY,
          );
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          pointAt("");
        }}
        onPointerLeave={() => pointAt("")}
      >
        <div className="image-center">
          {(!size || failed) && (
            <span role="status">
              {failed
                ? "Could not load the original PNG."
                : "Loading reference…"}
            </span>
          )}
          <div>
            <div
              className="image-crop"
              onPointerMove={locate}
              onPointerLeave={() => pointAt("")}
              style={{
                width: w * scale,
                height: h * scale,
                display: size ? "block" : "none",
              }}
            >
              <img
                src={url}
                alt={prompt.name + " · " + area.name}
                draggable={false}
                onLoad={(e) =>
                  setSize([
                    e.currentTarget.naturalWidth,
                    e.currentTarget.naturalHeight,
                  ])
                }
                onError={() => setFailed(true)}
                style={{
                  width: iw * scale,
                  height: ih * scale,
                  left: -x * scale,
                  top: -y * scale,
                  imageRendering: zoom >= 2 ? "pixelated" : "auto",
                }}
              />
              {prompt.panel && area.name === "Full sheet" && (
                <b
                  style={{
                    left: regions[0].x * scale,
                    top: regions[0].y * scale,
                    width: regions[0].w * scale,
                    height: regions[0].h * scale,
                  }}
                />
              )}
            </div>
            {markers && marks && (
              <div
                className="pose-numbers"
                aria-hidden
                style={{ height: labelHeight }}
              >
                {marks.map(([a], i) => (
                  <span
                    key={i}
                    data-current={i === activeMark}
                    style={{ left: (a - x) * scale }}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {markers && marks && (
        <div className="image-jump" role="group" aria-label="Jump to a marker">
          <button
            aria-label="Previous marker"
            onClick={() =>
              focusMark(activeMark <= 0 ? marks.length - 1 : activeMark - 1)
            }
          >
            <ChevronLeft size={16} />
          </button>
          <select
            aria-label="Image marker"
            value={activeMark}
            onChange={(e) => focusMark(Number(e.target.value))}
          >
            <option value={-1}>All markers</option>
            {marks.map((_, i) => (
              <option key={i} value={i}>
                {names?.[i] ?? area.name + " " + (i + 1)}
              </option>
            ))}
          </select>
          <button
            aria-label="Next marker"
            onClick={() => focusMark((activeMark + 1) % marks.length)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {size && (
        <div className="image-caption">
          <span>
            {w} × {h} px · {Math.round(scale * 100)}%
          </span>
          {marks && (
            <span>
              {names
                ? marks.length + " items"
                : marks.length + " visible · " + printed + " on label"}
            </span>
          )}
          <span>
            {point || "x " + (target?.[0] ?? x) + " · y " + (target?.[1] ?? y)}
          </span>
        </div>
      )}
    </section>
  );
}

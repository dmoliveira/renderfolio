import {
  ArrowUpRight,
  ChartNoAxesColumn,
  Check,
  Grid2X2,
  Plus,
  X,
} from "lucide-react";
import { playable } from "./measurements";
import type { Run, Prompt } from "./types";

// Keep one playable result per exact model for the same prompt. Choosing
// specific iterations and review protocols is still available in "Choose runs".
export function firstResults(rows: Run[]) {
  const first = new Map<string, Run>();
  for (const r of rows) {
    if (!playable(r)) continue;
    const seen = first.get(r.model);
    if (!seen || r.iteration < seen.iteration) first.set(r.model, r);
  }
  return first;
}

type Props = {
  ordered: Run[];
  chosen: string[];
  layouts: string[];
  tasks: Map<string, Prompt>;
  overlap: Prompt[];
  layout: string;
  first?: string;
  go: (query: Record<string, string>, reset?: boolean) => void;
};
export function ModelBrowser({
  ordered,
  chosen,
  layouts,
  tasks,
  overlap,
  layout,
  first,
  go,
}: Props) {
  const names = [...new Set(ordered.map((r) => r.model))];
  const suggested =
    chosen.length <= 2
      ? "2×1"
      : chosen.length <= 4
        ? "2×2"
        : chosen.length <= 6
          ? "3×2"
          : "3×3";
  const grid = layouts.includes(layout) ? layout : suggested;
  const focus = overlap.find((p) => p.id === first) ?? overlap[0];
  const ready = chosen.length >= 2 && !!focus;
  const select = (model: string) => {
    const rows = chosen.includes(model)
      ? chosen.filter((m) => m !== model)
      : [...chosen, model];
    go({ versus: rows.join(",") });
  };
  return (
    <>
      <div className="lineup" aria-label="Comparison set">
        <strong>
          {chosen.length
            ? chosen.length + " selected"
            : "Choose two or more models"}
        </strong>
        {chosen.length > 0 && (
          <button onClick={() => go({ versus: "", grid: "" })}>
            <X size={14} />
            Clear
          </button>
        )}
        <span className="match-count" aria-live="polite">
          {chosen.length >= 2
            ? overlap.length
              ? overlap.length +
                " shared " +
                (overlap.length === 1 ? "prompt" : "prompts")
              : "No shared results for this selection"
            : "Compare the first playable run on a shared prompt"}
        </span>
        {ready && (
          <select
            aria-label="Shared prompt"
            value={focus.id}
            onChange={(e) => go({ prompt: e.target.value })}
          >
            {overlap.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.name}
              </option>
            ))}
          </select>
        )}
        <span className="layout">
          <Grid2X2 size={15} />
          <select
            aria-label="Comparison grid"
            value={grid}
            onChange={(e) => go({ grid: e.target.value })}
          >
            {layouts.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </span>
        <button
          className="play"
          disabled={!ready}
          onClick={() =>
            go(
              {
                tab: "Compare",
                prompt: focus.id,
                versus: chosen.join(","),
                grid,
              },
              true,
            )
          }
        >
          Compare <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="shelf model-shelf">
        {names.map((name) => {
          const records = ordered.filter((r) => r.model === name);
          const { company, agent } = records[0];
          const usable = records.filter(playable);
          const seen = new Set<string>();
          const firstPerArea = usable.filter((r) => {
            const area = tasks.get(r.prompt)!.class;
            if (seen.has(area)) return false;
            seen.add(area);
            return true;
          });
          const images = [...new Set([...firstPerArea, ...usable])].slice(0, 3);
          const selected = chosen.includes(name);
          const prompts = new Set(usable.map((r) => r.prompt)).size;
          return (
            <article key={name} className={selected ? "in-set" : ""}>
              <button
                className="model-select"
                aria-label={"Select " + name}
                aria-pressed={selected}
                disabled={!usable.length}
                onClick={() => select(name)}
              >
                <span className="model-covers" data-count={images.length}>
                  {images.length ? (
                    images.map((r) => (
                      <img
                        src={"./runs/" + r.id + "/preview.jpg"}
                        loading="lazy"
                        decoding="async"
                        alt=""
                        key={r.id}
                      />
                    ))
                  ) : (
                    <span>Awaiting a playable result</span>
                  )}
                  {usable.length > 0 && (
                    <b>{selected ? <Check size={17} /> : <Plus size={17} />}</b>
                  )}
                </span>
                <small>
                  {company} · {agent}
                </small>
                <strong>{name}</strong>
                <span className="model-coverage">
                  {prompts} {prompts === 1 ? "prompt" : "prompts"} ·{" "}
                  {usable.length} of {records.length} playable
                </span>
              </button>
              <div className="model-links">
                <button
                  disabled={!usable.length}
                  onClick={() => go({ tab: "Explore", model: name }, true)}
                >
                  Explore <ArrowUpRight size={14} />
                </button>
                <button
                  onClick={() => go({ tab: "Statistics", model: name }, true)}
                >
                  <ChartNoAxesColumn size={15} /> Statistics
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

import { useEffect, useState } from "react";
import { Bookmark, Check, FolderOpen, PanelsTopLeft, X } from "lucide-react";
import type { Prompt, Run } from "./types";

// Store only replayable comparison controls. Viewer and other transient UI
// state, tracking parameters, and unrelated library filters stay out of saves.
const fields = [
  "prompt",
  "grid",
  "page",
  "display",
  "company",
  "model",
  "year",
  "iteration",
  "effort",
  "variant",
  "family",
  "pick",
  "versus",
  "order",
  "subclass",
  "browse",
  "arrange",
  "viewport",
  "blind",
  "mix",
];
const storageKey = "rf.comparison-views.v1";
export function snapshot(
  params: URLSearchParams,
  prompt: string,
  grid: string,
  page: number,
) {
  const view = new URLSearchParams();
  for (const field of fields) {
    const value = params.get(field);
    if (value) view.set(field, value);
  }
  view.set("prompt", prompt);
  view.set("grid", grid);
  if (page > 1) view.set("page", String(page));
  else view.delete("page");
  view.sort();
  return view.toString();
}
function loadViews(prompts: Map<string, Prompt>): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(raw))
      return [
        ...new Set(
          raw.filter(
            (v): v is string =>
              typeof v === "string" &&
              prompts.has(new URLSearchParams(v).get("prompt") || ""),
          ),
        ),
      ];
  } catch {
    /* Storage is optional. */
  }
  return [];
}
export function useSavedViews(prompts: Map<string, Prompt>) {
  const [views, set] = useState(() => loadViews(prompts));
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey || !e.key) set(loadViews(prompts));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [prompts]);
  function toggle(view: string) {
    const current = temporary ? views : loadViews(prompts);
    const next = current.includes(view)
      ? current.filter((v) => v !== view)
      : [view, ...current];
    set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  return { views, toggle, temporary };
}
export function SavedViews({
  saved,
  prompts,
  runs,
  restore,
}: {
  saved: ReturnType<typeof useSavedViews>;
  prompts: Map<string, Prompt>;
  runs: Map<string, Run>;
  restore: (params: Record<string, string>) => void;
}) {
  return (
    <section className="saved-workspaces" aria-label="Saved comparison views">
      <h3>
        <Bookmark size={15} />
        Saved views
      </h3>
      {!saved.views.length && (
        <p>Use Save view to keep this prompt, model selection and layout.</p>
      )}
      {saved.views.map((view) => {
        const q = new URLSearchParams(view),
          p = prompts.get(q.get("prompt")!);
        if (!p) return null;
        const names = (q.get("pick") || "")
          .split(",")
          .map((id) => runs.get(id)?.name)
          .filter(Boolean);
        const selection = q.get("blind")
          ? "Blind"
          : q.get("versus")?.split(",").join(", ") ||
            [...new Set(names)].join(", ") ||
            q.get("model") ||
            q.get("company") ||
            (q.get("family") === "gpt" ? "GPT only" : "All models");
        const summary = [
          selection,
          q.get("grid"),
          q.get("iteration"),
          q.get("effort"),
          q.get("year"),
          q.get("variant"),
          q.get("display") === "metrics" ? "Measurements" : "Renders",
          q.has("page") ? "Page " + q.get("page") : "",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <div key={view} className="saved-view-row">
            <button
              title={p.name + " · " + summary}
              onClick={() =>
                restore(
                  Object.fromEntries(
                    [...q].filter(([k]) => fields.includes(k)),
                  ),
                )
              }
            >
              <FolderOpen size={15} />
              <span>
                <strong>{p.name}</strong>
                <small>{summary}</small>
              </span>
            </button>
            <button
              className="remove-view"
              aria-label={"Remove saved view " + p.name + " · " + summary}
              onClick={() => saved.toggle(view)}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
      {saved.temporary && (
        <p role="status">Saved for this tab. Device storage is unavailable.</p>
      )}
    </section>
  );
}
export function SaveView({
  active,
  toggle,
}: {
  active: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className="save-view"
      aria-label={active ? "View saved" : "Save view"}
      aria-pressed={active}
      title={
        active
          ? "Remove this saved comparison"
          : "Save this comparison on this device"
      }
      onClick={toggle}
    >
      {active ? <Check size={16} /> : <PanelsTopLeft size={16} />}
      <span>{active ? "View saved" : "Save view"}</span>
    </button>
  );
}
export function RunMeasurements({
  rows,
  open,
  duration,
  price,
  fmt,
}: {
  rows: Run[];
  open: (r: Run) => void;
  duration: (r: Run) => string;
  price: (r: Run) => string;
  fmt: (n: number | null) => string;
}) {
  return (
    <div
      className="table workspace-table"
      role="region"
      aria-label="Comparison measurements"
      tabIndex={0}
    >
      <table>
        <thead>
          <tr>
            {[
              "Model",
              "Run",
              "Effort",
              "Generation time",
              "Input tokens",
              "Cached tokens",
              "Output tokens",
              "Reasoning tokens",
              "Total tokens",
              "Cost",
            ].map((s) => (
              <th key={s} scope="col">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <button onClick={() => open(r)}>
                  <strong>{r.name}</strong>
                  <small>
                    {r.company} · {r.model}
                  </small>
                </button>
              </td>
              <td>{r.iteration}</td>
              <td>{r.effort}</td>
              <td title={r.timingNote}>{duration(r)}</td>
              {[r.input, r.cached, r.output, r.reasoning, r.total].map(
                (v, i) => (
                  <td key={i}>
                    {fmt(v)}
                    {r.partialUsage && v != null ? "*" : ""}
                  </td>
                ),
              )}
              <td>{price(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import {
  areaInfo,
  areaOptions,
  CatalogPicker,
  Glyph,
} from "./catalog-navigation";
import { ReleasePanel } from "./release-panel";
import { ImageInspector } from "./image-inspector";
import { SaveButton, type Bookmarks } from "./bookmarks";
import { playable, AttemptSummary, FirstDelivery } from "./measurements";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Bookmark,
  Boxes,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  Clock3,
  Copy,
  Download,
  FileText,
  Images,
  Layers3,
  LayoutGrid,
  List,
  SlidersHorizontal,
  LoaderCircle,
  Search,
  ScanEye,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  families,
  type Matrix,
  type Prompt,
  type Run,
  type ProgressState,
} from "./types";

export type Index = Map<string, Run[]>;
export const titles: Record<ProgressState, string> = {
  verified: "Verified",
  running: "Running",
  held: "Held",
  saved: "Awaiting checks",
  queued: "Queued",
};
export function tally(p: Prompt, matrix: Matrix) {
  return families.filter((k) => matrix.states[p.id]?.[k] === "verified").length;
}
function Cover({
  p,
  byPrompt,
  small = false,
}: {
  p: Prompt;
  byPrompt: Index;
  small?: boolean;
}) {
  const r = byPrompt.get(p.id)?.find(playable);
  return (
    <span
      aria-hidden="true"
      className={"cover" + (small ? " thumb" : "")}
      style={{ "--accent": areaInfo(p.class).color } as React.CSSProperties}
    >
      {r ? (
        <img
          src={"./runs/" + r.id + "/preview.jpg"}
          loading="lazy"
          decoding="async"
          alt=""
        />
      ) : (
        <>
          <i />
          <Glyph area={p.class} size={small ? 20 : 42} />
        </>
      )}
    </span>
  );
}
export function PromptQueue({
  rows,
  prompt,
  byPrompt,
  choose,
}: {
  rows: Prompt[];
  prompt: Prompt;
  byPrompt: Index;
  choose: (p: Prompt) => void;
}) {
  const index = rows.indexOf(prompt);
  const start = Math.max(0, Math.min(index - 2, rows.length - 6));
  return (
    <section className="prompt-queue" aria-label="Prompt queue">
      <div className="queue-heading">
        <strong>Prompt queue</strong>
        <small>
          {rows.length > 6 ? start + 1 + "–" + (start + 6) + " of " : ""}
          {rows.length}
        </small>
      </div>
      {rows.slice(start, start + 6).map((p, i) => (
        <React.Fragment key={p.id}>
          {(!i || rows[start + i - 1].class !== p.class) && (
            <div className="catalog-section">{areaInfo(p.class).section}</div>
          )}
          <button
            className="queue-prompt"
            aria-current={p === prompt ? "page" : undefined}
            onClick={() => choose(p)}
          >
            <Cover p={p} byPrompt={byPrompt} small />
            <span>
              <strong>{p.name}</strong>
              <small>{p.subclass}</small>
            </span>
          </button>
        </React.Fragment>
      ))}
    </section>
  );
}
type SidebarProps = {
  bookmarks: Bookmarks;
  showSaved: () => void;
  prompts: Prompt[];
  prompt: Prompt;
  classes: string[];
  areaCounts: Map<string, number>;
  group: Prompt[];
  byPrompt: Index;
  chooseClass: (c: string) => void;
  choosePrompt: (p: Prompt) => void;
  subPicker: React.ReactNode;
  queue: React.ReactNode;
  savedViews: React.ReactNode;
  browse: () => void;
  find: () => void;
  matrix: Matrix;
};
export function Sidebar({
  bookmarks,
  showSaved,
  prompts,
  prompt,
  classes,
  areaCounts,
  chooseClass,
  choosePrompt,
  group,
  byPrompt,
  subPicker,
  queue,
  savedViews,
  browse,
  find,
  matrix,
}: SidebarProps) {
  const [directory, setDirectory] = useState(() => {
    try {
      return localStorage.getItem("rf.rail") === "areas";
    } catch {
      return false;
    }
  });
  function switchRail(areas: boolean) {
    setDirectory(areas);
    try {
      localStorage.setItem("rf.rail", areas ? "areas" : "queue");
    } catch {
      /* Optional preference. */
    }
  }
  const selected = useRef<HTMLButtonElement>(null);
  // Unpinned branches follow the current prompt. Explicit choices persist
  // independently, including a deliberately collapsed current area.
  const [folds, setFolds] = useState<Record<string, boolean>>(() => {
    try {
      const value = JSON.parse(
        localStorage.getItem("rf.library.folds") ?? "{}",
      );
      return Object.fromEntries(
        Object.entries(value).filter(([, v]) => typeof v === "boolean"),
      ) as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const areaKey = (area: string) => "area/" + area;
  const topicKey = (area: string, topic: string) => areaKey(area) + "/" + topic;
  const expanded = (area: string) =>
    folds[areaKey(area)] ?? prompt.class === area;
  const any = classes.some(expanded);
  function remember(next: Record<string, boolean>) {
    setFolds(next);
    try {
      localStorage.setItem("rf.library.folds", JSON.stringify(next));
    } catch {
      /* The active library still works without storage. */
    }
  }
  function fold(key: string, open: boolean) {
    remember({ ...folds, [key]: open });
  }
  function jump(c: string) {
    const next = { ...folds };
    delete next[areaKey(c)];
    const first = prompts.find((p) => p.class === c);
    if (first) delete next[topicKey(c, first.subclass)];
    remember(next);
    chooseClass(c);
  }
  useEffect(() => {
    const el = selected.current;
    const list = el?.closest(".tree");
    if (el && list) {
      const bounds = el.getBoundingClientRect(),
        frame = list.getBoundingClientRect();
      if (bounds.top < frame.top + 80 || bounds.bottom > frame.bottom)
        list.scrollTop +=
          bounds.top -
          frame.top -
          Math.min(138, Math.max(84, frame.height / 3));
    }
  }, [prompt, directory]);
  return (
    <aside className="library">
      <div className="side-head">
        <button onClick={find} className="finder" aria-label="Find a prompt">
          <Search size={16} /> Find a prompt <kbd>/</kbd>
        </button>
        {bookmarks.saved.size > 0 && (
          <button onClick={showSaved} className="saved-link">
            <Bookmark size={15} />
            Saved prompts <small>{bookmarks.saved.size}</small>
          </button>
        )}
        <div
          className="workspace-switch rail-switch"
          role="group"
          aria-label="Library navigation"
        >
          <button aria-pressed={!directory} onClick={() => switchRail(false)}>
            <List size={14} />
            Queue
          </button>
          <button aria-pressed={directory} onClick={() => switchRail(true)}>
            <Layers3 size={14} />
            All areas
          </button>
        </div>
        {directory && (
          <div className="side-title">
            <CatalogPicker
              label="Jump to area"
              caption="Library"
              value={prompt.class}
              choices={areaOptions(classes, areaCounts)}
              choose={jump}
              icon={<Layers3 size={15} />}
            />
            <button
              className="fold-all"
              aria-label={any ? "Collapse all sections" : "Expand all sections"}
              title={any ? "Collapse all sections" : "Expand all sections"}
              onClick={() =>
                remember({
                  ...folds,
                  ...Object.fromEntries(classes.map((c) => [areaKey(c), !any])),
                })
              }
            >
              {any ? (
                <ChevronsDownUp size={15} />
              ) : (
                <ChevronsUpDown size={15} />
              )}
            </button>
            <button onClick={browse}>
              All {prompts.length} <ArrowUpRight size={13} />
            </button>
          </div>
        )}
      </div>
      {directory ? (
        <div className="tree classes" role="group" aria-label="Class">
          {classes.map((c, i) => {
            const active = c === prompt.class;
            const open = expanded(c);
            const id = "library-area-" + i;
            const { label, section } = areaInfo(c);
            const all = prompts.filter((p) => p.class === c);
            const rows = active ? group : all;
            const topics =
              rows.length <= 3
                ? [""]
                : [...new Set(rows.map((p) => p.subclass))];
            return (
              <div className="library-area" key={c}>
                {(!i || section !== areaInfo(classes[i - 1]).section) && (
                  <div className="catalog-section">{section}</div>
                )}
                <div className="area-row">
                  <button
                    className="area"
                    aria-label={c}
                    title={
                      active
                        ? (open ? "Collapse " : "Expand ") + label
                        : "Go to " + label
                    }
                    aria-pressed={active}
                    aria-expanded={active ? open : undefined}
                    aria-controls={active ? id : undefined}
                    onClick={() => (active ? fold(areaKey(c), !open) : jump(c))}
                  >
                    <Glyph area={c} />
                    <span>{label}</span>
                    <small>{all.length}</small>
                  </button>
                  <button
                    className="fold-area"
                    aria-label={(open ? "Collapse " : "Expand ") + label}
                    title={(open ? "Collapse " : "Expand ") + label}
                    aria-controls={id}
                    aria-expanded={open}
                    onClick={() => fold(areaKey(c), !open)}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
                <div className="branch" id={id} hidden={!open}>
                  {open && (
                    <>
                      {active && subPicker}
                      {topics.map((topic, j) => {
                        const key = topicKey(c, topic);
                        const section = topic
                          ? rows.filter((p) => p.subclass === topic)
                          : rows;
                        const current = active && prompt.subclass === topic;
                        const single = topics.length === 1;
                        const visible = single || (folds[key] ?? current);
                        const region = id + "-topic-" + j;
                        return (
                          <div key={topic} className="library-topic">
                            {!single && (
                              <button
                                className="fold-topic"
                                aria-expanded={visible}
                                aria-controls={region}
                                onClick={() => fold(key, !visible)}
                                title={topic}
                              >
                                <ChevronRight size={13} />
                                <span>{topic}</span>
                                <small>{section.length}</small>
                              </button>
                            )}
                            <div className="tabs" id={region} hidden={!visible}>
                              {visible &&
                                section.map((t) => {
                                  const n = tally(t, matrix);
                                  return (
                                    <button
                                      key={t.id}
                                      ref={prompt === t ? selected : null}
                                      className={t === prompt ? "active" : ""}
                                      aria-current={
                                        t === prompt ? "page" : undefined
                                      }
                                      onClick={() => choosePrompt(t)}
                                    >
                                      <Cover p={t} byPrompt={byPrompt} small />
                                      <span>
                                        <strong>
                                          {t.name}
                                          {bookmarks.saved.has(t.id) && (
                                            <Bookmark
                                              className="saved-mark"
                                              size={11}
                                              fill="currentColor"
                                              aria-label="Saved"
                                            />
                                          )}
                                        </strong>
                                        <small>
                                          #{t.id} <em>·</em>{" "}
                                          {n ? n + "/4 GPT" : "Pending"}
                                        </small>
                                      </span>
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rail-workspace">
          {queue}
          {savedViews}
        </div>
      )}
    </aside>
  );
}
export function matches(p: Prompt, value: string) {
  const search = [
    p.id,
    p.idea,
    p.name,
    p.class,
    areaInfo(p.class).label,
    areaInfo(p.class).section,
    p.subclass,
    p.collection,
    p.text.split("\n\n").slice(0, 2).join(" "),
    p.asset?.split("/").pop(),
  ]
    .join(" ")
    .toLowerCase();
  return value
    .toLowerCase()
    .trim()
    .replace(/^#/, "")
    .split(/\s+/)
    .every((s) => search.includes(s));
}
export function Find({
  bookmarks,
  prompts,
  byPrompt,
  choose,
  matrix,
}: {
  prompts: Prompt[];
  byPrompt: Index;
  choose: (p: Prompt) => void;
  matrix: Matrix;
  bookmarks: Bookmarks;
}) {
  const [query, set] = useState("");
  const [mode, setMode] = useState("All");
  const [i, cursor] = useState(0);
  useEffect(() => {
    document.querySelector<HTMLInputElement>(".quick input")?.focus();
  }, []);
  const filtered = prompts
    .filter(
      (p) =>
        (mode === "All" ||
          (mode === "Saved"
            ? bookmarks.saved.has(p.id)
            : byPrompt.get(p.id)?.some(playable))) &&
        matches(p, query),
    )
    .sort(
      (a, b) =>
        Number(b.id === query || b.idea === query) -
        Number(a.id === query || a.idea === query),
    );
  const page = filtered.slice(0, 60);
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [i, query, mode]);
  return (
    <div className="quick">
      <label className="search">
        <Search size={18} />
        <input
          type="search"
          aria-label="Search all prompts"
          autoFocus
          value={query}
          placeholder="Name, number, topic, input file…"
          onChange={(e) => {
            set(e.target.value);
            cursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && page[i]) choose(page[i]);
            else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              cursor((prev) =>
                page.length
                  ? (prev + (e.key === "ArrowDown" ? 1 : -1) + page.length) %
                    page.length
                  : 0,
              );
            }
          }}
        />
      </label>
      <div className="quick-scope" role="group" aria-label="Search in">
        {["All", "With results", "Saved"].map((item) => (
          <button
            key={item}
            aria-pressed={item === mode}
            onClick={(e) => {
              setMode(item);
              cursor(0);
              e.currentTarget
                .closest(".quick")
                ?.querySelector("input")
                ?.focus();
            }}
          >
            {item === "Saved" && <Bookmark size={13} />} {item}
          </button>
        ))}
      </div>
      <p>
        {filtered.length.toLocaleString()} matches{" "}
        {page.length < filtered.length ? "· Showing the first 60" : ""}
      </p>
      {!page.length && (
        <p className="no-matches">
          {mode === "Saved" && !bookmarks.saved.size
            ? "Bookmark a prompt to find it here on this device."
            : "Try a different title, number or topic."}
        </p>
      )}
      <div className="quick-list">
        {page.map((p, k) => (
          <button
            className={i === k ? "current" : ""}
            onClick={() => choose(p)}
            key={p.id}
            ref={i === k ? current : null}
          >
            <Cover byPrompt={byPrompt} p={p} small />
            <span>
              <strong>
                {p.name}
                {bookmarks.saved.has(p.id) && (
                  <Bookmark
                    className="saved-mark"
                    size={12}
                    fill="currentColor"
                    aria-label="Saved"
                  />
                )}
              </strong>
              <small>
                #{p.id} · {p.subclass}
              </small>
            </span>
            <small>{tally(p, matrix)}/4</small>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function PromptPanel({
  p,
  matrix,
  git,
  reports,
  iterations,
}: {
  p: Prompt;
  matrix: Matrix;
  git: string;
  reports?: Record<string, string>;
  iterations: number[];
}) {
  const byReport = new Map<string, number[]>();
  for (const run of [...new Set(iterations)].sort((a, b) => a - b)) {
    const path = reports?.[p.id + "/" + run];
    if (path) byReport.set(path, [...(byReport.get(path) ?? []), run]);
  }
  const [busy, setBusy] = useState(false),
    [notice, say] = useState("");
  const [inspecting, inspect] = useState(false);
  const wav = p.asset?.endsWith(".wav");
  const inputName = p.asset?.split("/").pop();
  async function download() {
    setBusy(true);
    say("");
    try {
      const { downloadPrompt } = await import("./pack");
      await downloadPrompt(p, matrix.models);
      say("Files verified. Download started.");
    } catch (e) {
      say(
        e instanceof Error ? e.message : "Download failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const copy = () =>
    navigator.clipboard
      .writeText(p.text)
      .then(() => say("Prompt copied"))
      .catch(() => say("Select and copy the prompt text above."));
  return (
    <div className="brief">
      <div className="brief-actions">
        <button className="play" onClick={download} disabled={busy}>
          {busy ? <LoaderCircle size={16} /> : <Download size={16} />}Download
          kit
        </button>
        <button onClick={copy}>
          <Copy size={16} />
          Copy prompt
        </button>
        {p.asset?.endsWith(".png") && (
          <button
            onClick={() => inspect((v) => !v)}
            aria-expanded={inspecting}
            aria-controls="prompt-image"
          >
            <ScanEye size={16} /> Inspect image
          </button>
        )}
        <a
          className="tag"
          href={git + "/blob/main/prompts/" + p.id + ".md"}
          target="_blank"
          rel="noreferrer"
        >
          Brief <ArrowUpRight size={14} />
        </a>
        <a
          className="tag"
          href={git + "/blob/main/prompts/" + p.rules + ".md"}
          target="_blank"
          rel="noreferrer"
        >
          Rules <ArrowUpRight size={14} />
        </a>
      </div>
      <p role="status">{notice}</p>
      {p.asset?.endsWith(".png") && (
        <div id="prompt-image" hidden={!inspecting}>
          {inspecting && <ImageInspector prompt={p} />}
        </div>
      )}
      <div className="prompt-text">{p.text}</div>
      {[...byReport].map(([report, runs]) => (
        <p key={report}>
          <a
            href={git + "/blob/main/docs/" + report}
            target="_blank"
            rel="noreferrer"
          >
            Comparison notes and measurements ·{" "}
            {runs.map((n) => "Run " + n).join(" + ")} <ArrowUpRight size={14} />
          </a>
        </p>
      ))}
      <h3>Reproduction kit</h3>
      <p>
        Exact instructions, an offline viewer, a file manifest with SHA-256
        checksums, Three.js r188 with OrbitControls and its license
        {p.asset ? ", plus the original input below" : ""}.
      </p>
      {p.asset && (
        <div className="asset-box">
          {wav ? (
            <audio controls preload="none" src={"./" + p.asset} />
          ) : (
            <a
              target="_blank"
              rel="noreferrer"
              href={"./" + p.asset}
              className="sheet"
            >
              <img alt={p.name + " reference"} src={"./" + p.asset} />
              {p.panel && (
                <b
                  style={{
                    top: ((p.panel[0] - 1) * 100) / 3 + "%",
                    left: (p.panel[1] - 1) * 25 + "%",
                  }}
                />
              )}
            </a>
          )}
          <div>
            <strong>{inputName}</strong>
            {p.panel && (
              <p>
                Row {p.panel[0]}, column {p.panel[1]} from the top left
              </p>
            )}
            <a download={inputName} href={"./" + p.asset}>
              <Download size={15} /> Original {wav ? "WAV" : "PNG"}
            </a>
          </div>
        </div>
      )}
      <details>
        <summary>Verify files</summary>
        <p>Prompt SHA-256</p>
        <code>{p.hash}</code>
        {p.assetHash && (
          <>
            <p>Input SHA-256</p>
            <code>{p.assetHash}</code>
          </>
        )}
        <a
          href={git + "/blob/main/docs/reproducing.md"}
          target="_blank"
          rel="noreferrer"
        >
          Reproduction guide ↗
        </a>
      </details>
    </div>
  );
}

type PageProps = {
  bookmarks: Bookmarks;
  prompts: Prompt[];
  pool: Prompt[];
  matrix: Matrix;
  byPrompt: Index;
  lookup: Map<string, Run>;
  get: (k: string) => string;
  go: (v: Record<string, string>, reset?: boolean, replace?: boolean) => void;
  filters: React.ReactNode;
  progress: boolean;
  preview: (rows: Run[]) => void;
};
export function Pager({
  page,
  count,
  change,
}: {
  page: number;
  count: number;
  change: (n: number) => void;
}) {
  if (count <= 1) return null;
  return (
    <div className="pager">
      <button
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => change(page - 1)}
      >
        <ChevronLeft size={16} />
      </button>
      <span>
        {page} / {count}
      </span>
      <button
        aria-label="Next page"
        disabled={page >= count}
        onClick={() => change(page + 1)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
const stateIcon: Record<ProgressState, LucideIcon> = {
  verified: Check,
  held: CircleAlert,
  running: LoaderCircle,
  saved: Clock3,
  queued: Clock3,
};
export function LibraryPage({
  bookmarks,
  prompts,
  pool,
  matrix,
  byPrompt,
  get,
  go,
  lookup,
  filters,
  progress,
  preview,
}: PageProps) {
  const collection = get("collection"),
    status = get("status"),
    query = get("q"),
    model = get("check");
  const [expanded, expand] = useState(false);
  const list = !progress && get("view") === "list";
  const savedOnly = !progress && get("saved") === "1";
  const activeFilters = [
    collection,
    get("inputs"),
    model,
    status,
    get("class"),
    get("subclass"),
  ].filter(Boolean).length;
  const filtered = pool.filter((p) => {
    if (savedOnly && !bookmarks.saved.has(p.id)) return false;
    if (collection && p.collection !== collection) return false;
    if (get("inputs") === "assets" && !p.asset) return false;
    if (get("inputs") === "image" && !p.asset?.endsWith(".png")) return false;
    if (get("inputs") === "audio" && !p.asset?.endsWith(".wav")) return false;
    if (get("inputs") === "inline" && p.asset) return false;
    if (query && !matches(p, query)) return false;
    if (!status) return true;
    if (status === "complete") return tally(p, matrix) === families.length;
    if (status === "available") return byPrompt.get(p.id)?.some(playable);
    return families.some(
      (key) =>
        (!model || key === model) &&
        (matrix.states[p.id]?.[key] ?? "queued") === status,
    );
  });
  const per = progress ? 40 : 24,
    count = Math.max(1, Math.ceil(filtered.length / per)),
    page = Math.min(count, Math.max(1, parseInt(get("page")) || 1));
  const visible = filtered.slice((page - 1) * per, page * per);
  const pager = (
    <Pager
      page={page}
      count={count}
      change={(n) => {
        go({ page: String(n) });
        window.scrollTo({ top: 0 });
      }}
    />
  );
  const set = (key: string) => (value: string) => go({ [key]: value });
  const view = (p: Prompt, detail = "") =>
    go(
      {
        tab: "Compare",
        prompt: p.id,
        grid: "2×2",
        detail,
        browse: savedOnly
          ? "saved"
          : status === "complete"
            ? "complete"
            : status === "available"
              ? "ready"
              : "",
      },
      true,
    );
  const nDone = prompts.reduce((sum, p) => sum + tally(p, matrix), 0);
  const nAll = prompts.length * families.length;
  const completeSets = progress
    ? prompts.filter((p) => tally(p, matrix) === 4).length
    : 0;
  return (
    <>
      {progress && (
        <>
          <div className="summary-bar">
            <strong>
              {nDone.toLocaleString()}{" "}
              <span>/ {nAll.toLocaleString()} verified</span>
            </strong>
            <span>
              {completeSets} complete sets · {matrix.retries} retries
            </span>
            <small>
              Snapshot {matrix.updated.slice(0, 16).replace("T", " ")} UTC
            </small>
          </div>
          <div className="model-progress">
            {families.map((key) => {
              const n = (state: ProgressState) =>
                prompts.filter(
                  (p) => (matrix.states[p.id]?.[key] ?? "queued") === state,
                ).length;
              const passed = n("verified"),
                ratio = passed / prompts.length;
              return (
                <button
                  key={key}
                  aria-pressed={model === key}
                  onClick={() =>
                    go({
                      check: model === key ? "" : key,
                      status:
                        model === key
                          ? ""
                          : status && status in titles
                            ? status
                            : "verified",
                    })
                  }
                >
                  <div>
                    <strong>{matrix.models[key]}</strong>
                    <span>{(ratio * 100).toFixed(1)}%</span>
                  </div>
                  <div className="meter">
                    <i style={{ width: 100 * ratio + "%" }} />
                  </div>
                  <div>
                    <span>{passed} verified</span>
                    <small>
                      {n("running")} running · {n("held")} held
                    </small>
                  </div>
                </button>
              );
            })}
          </div>
          <ReleasePanel
            open={get("updates") === "1"}
            toggle={() =>
              go(
                {
                  updates: get("updates") === "1" ? "" : "1",
                  page: get("page"),
                },
                false,
                true,
              )
            }
            verified={nDone}
            sets={completeSets}
            total={nAll}
          />
          <FirstDelivery matrix={matrix} />
          <AttemptSummary
            matrix={matrix}
            open={get("attempts") === "1"}
            toggle={() =>
              go(
                {
                  attempts: get("attempts") === "1" ? "" : "1",
                  page: get("page"),
                },
                false,
                true,
              )
            }
          />
        </>
      )}
      <div className={"filter-bar" + (expanded ? " expanded-filters" : "")}>
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search name, ID or task…"
            value={query}
            aria-label="Search prompts"
            onChange={(e) => go({ q: e.target.value }, false, true)}
          />
        </label>
        <button
          className="library-filter"
          aria-expanded={expanded}
          aria-controls="library-filters"
          aria-label="Prompt filters"
          aria-pressed={expanded || activeFilters > 0}
          onClick={() => expand(!expanded)}
        >
          <SlidersHorizontal size={17} /> {activeFilters || null}
        </button>
        <div id="library-filters">
          {filters}
          <CatalogPicker
            label="Collection"
            value={collection}
            choose={set("collection")}
            icon={<Layers3 size={15} />}
            choices={[
              { value: "", label: "All collections" },
              ...[...new Set(prompts.map((p) => p.collection))].map(
                (value) => ({ value, label: value }),
              ),
            ]}
          />
          <CatalogPicker
            label="Input type"
            value={get("inputs")}
            choose={set("inputs")}
            icon={<Images size={15} />}
            choices={[
              { value: "", label: "All inputs" },
              { value: "assets", label: "With files" },
              { value: "image", label: "Images" },
              {
                value: "audio",
                label: "Audio files",
                icon: <AudioLines size={15} />,
              },
              {
                value: "inline",
                label: "Text only",
                icon: <FileText size={15} />,
              },
            ]}
          />
          <CatalogPicker
            label="Run status"
            value={status}
            choose={set("status")}
            icon={<Clock3 size={15} />}
            choices={[
              { value: "", label: "All statuses" },
              { value: "complete", label: "All four verified" },
              { value: "available", label: "Has results" },
              ...Object.entries(titles).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
          {progress && (
            <CatalogPicker
              label="Status for model"
              value={model}
              choose={set("check")}
              icon={<Boxes size={15} />}
              choices={[
                { value: "", label: "Any model" },
                ...families.map((value) => ({
                  value,
                  label: matrix.models[value],
                })),
              ]}
            />
          )}
          {(savedOnly || query || activeFilters > 0) && (
            <button
              onClick={() =>
                go(
                  {
                    tab: progress ? "Progress" : "Prompts",
                    view: list ? "list" : "",
                  },
                  true,
                )
              }
            >
              <X size={14} />
              Reset
            </button>
          )}
        </div>
      </div>
      <div className="results-line">
        {!progress && (
          <div className="library-choices">
            <button
              aria-pressed={savedOnly}
              onClick={() => go({ saved: savedOnly ? "" : "1" })}
              title="Bookmarks on this device"
            >
              <Bookmark size={15} fill={savedOnly ? "currentColor" : "none"} />{" "}
              Saved {bookmarks.saved.size}
            </button>
            <button
              aria-pressed={status === "available"}
              onClick={() =>
                go({ status: status === "available" ? "" : "available" })
              }
            >
              With results
            </button>
            <button
              aria-pressed={status === "complete"}
              onClick={() =>
                go({ status: status === "complete" ? "" : "complete" })
              }
            >
              All four verified
            </button>
          </div>
        )}
        <span aria-live="polite">
          {filtered.length.toLocaleString()}{" "}
          {filtered.length === 1 ? "prompt" : "prompts"}
        </span>
        {pager}
        {!progress && (
          <div className="shelf-modes" role="group" aria-label="Prompt view">
            <button
              aria-label="Card view"
              title="Card view"
              aria-pressed={!list}
              onClick={() => go({ view: "", page: String(page) })}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              aria-label="List view"
              title="Compact list"
              aria-pressed={list}
              onClick={() => go({ view: "list", page: String(page) })}
            >
              <List size={17} />
            </button>
          </div>
        )}
      </div>
      {progress ? (
        <div className="table matrix-table">
          <table>
            <thead>
              <tr>
                <th>Prompt</th>
                {families.map((key) => (
                  <th key={key}>{matrix.models[key]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td>
                    <button onClick={() => view(p)}>
                      <Glyph area={p.class} />
                      <small>{p.id}</small>
                      {p.name}
                    </button>
                  </td>
                  {families.map((key) => {
                    const status = matrix.states[p.id]?.[key] ?? "queued";
                    const entry = lookup.get(p.id + "/" + key + "/01"),
                      Icon = stateIcon[status];
                    const cell = (
                      <>
                        <Icon size={14} />
                        {titles[status]}
                      </>
                    );
                    return (
                      <td key={key} className={status}>
                        {entry && status === "verified" ? (
                          <button onClick={() => view(p, entry.id)}>
                            {cell}
                            <ArrowUpRight size={13} />
                          </button>
                        ) : (
                          <span>{cell}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={"shelf prompt-shelf" + (list ? " prompt-list" : "")}>
          {visible.map((p) => {
            const n = tally(p, matrix);
            const ready = (byPrompt.get(p.id) ?? []).filter(playable);
            return (
              <article key={p.id}>
                <button className="open-brief" onClick={() => view(p)}>
                  <Cover p={p} byPrompt={byPrompt} />
                  <span className="library-id">#{p.id}</span>
                  <span className="library-meta">
                    <Glyph area={p.class} size={14} />
                    {p.subclass}
                  </span>
                  <strong>{p.name}</strong>
                  <span className="task-line">{p.text.split("\n")[0]}</span>
                </button>
                {ready.length > 0 && (
                  <button
                    className="shelf-preview"
                    title="Quick preview"
                    aria-label={"Preview " + p.name}
                    onClick={() => preview(ready)}
                  >
                    <ScanEye size={18} />
                  </button>
                )}
                <div className="shelf-foot">
                  <SaveButton prompt={p} bookmarks={bookmarks} />
                  <button
                    onClick={() => view(p, "prompt")}
                    aria-label={"Instructions for " + p.name}
                    title={"Instructions for " + p.name}
                  >
                    {p.asset ? <Download size={14} /> : <FileText size={14} />}{" "}
                    <span>
                      {p.asset
                        ? "Kit + " + (p.asset.endsWith(".wav") ? "WAV" : "PNG")
                        : "Prompt"}
                    </span>
                  </button>
                  <button onClick={() => view(p)}>
                    {n ? n + "/4 GPT" : "View task"} <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!filtered.length && (
        <p className="empty">
          {savedOnly && !bookmarks.saved.size
            ? "Use the bookmark icon on any prompt to save it on this device."
            : "No prompts match these filters."}
        </p>
      )}
      <div className="results-line end">{pager}</div>
    </>
  );
}

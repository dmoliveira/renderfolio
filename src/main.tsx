import {
  snapshot,
  useSavedViews,
  SavedViews,
  SaveView,
  RunMeasurements,
} from "./comparison-workspace";
import {
  areaOptions,
  CatalogPicker,
  Glyph,
  orderedAreas,
} from "./catalog-navigation";
import { filterChecks } from "./check-filter.js";
import {
  CheckCell,
  CheckPicker,
  CheckNotice,
  InteractionChecks,
} from "./interaction-checks";
import { PromptNav, type PromptGroups } from "./prompt-nav";
import { SaveButton, useBookmarks } from "./bookmarks";
import { SplitView } from "./split";
import { Controller } from "./gamepad/controller";
import { isGame } from "./gamepad/profiles";
import padBridge from "./gamepad/bridge.js?raw";
import { TouchKeys } from "./touch";
import { Experiment, runtimeNotice } from "./experiment";
import { Appearance, LayoutChooser, TabIcon, layouts } from "./appearance";
import {
  QuickPreview,
  useMoveCards,
  arrangement,
  useSwipe,
} from "./interaction";
import { ModelBrowser, firstResults } from "./models";
import {
  AttemptHistory,
  Measurements,
  matchedIDs,
  playable as canPlay,
} from "./measurements";
import { timingGap, overlapPrompts } from "./timing.js";
import browserWindows from "../docs/browser-overlap.json";
import { sourceText } from "./source";
import { readStatic } from "./static";
import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { commands, useScreen } from "./controls";
import { createRoot } from "react-dom/client";
import { frame } from "./frame";
import {
  LayoutGrid,
  Table2,
  Building2,
  ArrowUpRight,
  ArrowRight,
  ArrowDownWideNarrow,
  Columns2,
  ChevronDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CircleAlert,
  Download,
  Eye,
  EyeOff,
  FileText,
  ScanEye,
  Hand,
  X,
  Undo2,
  Keyboard,
  Layers3,
  Maximize2,
  Menu,
  Minimize2,
  PanelLeft,
  PanelLeftClose,
  Play,
  Search,
  Share2,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Square,
  Zap,
} from "lucide-react";
import {
  Sidebar,
  PromptQueue,
  PromptPanel,
  Find,
  LibraryPage,
  Pager,
  tally,
  type Index,
} from "./library";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import { pages } from "./pages.js";
import "./style.css";
import "./studio.css";
import "./gallery.css";
import "./comparison-workspace.css";
import { type Run, type Prompt, type Archive } from "./types";
const statsPageSize = 75;
const git = "https://github.com/dmoliveira/renderfolio";

const root = createRoot(document.querySelector("#root")!);
const fmt = (n: number | null | undefined) =>
  n == null ? "—" : n.toLocaleString("en-US");
const duration = (r: Run) =>
  Math.floor(r.seconds / 60) +
  "m " +
  String(Math.floor(r.seconds % 60)).padStart(2, "0") +
  "s";
const price = (r: Run) =>
  r.cost == null ? "Cost —" : (r.estimate ? "≈ $" : "$") + r.cost.toFixed(3);
const unique = (a: string[]) => Array.from(new Set(a));
const path = (r: Run) => "./runs/" + r.id + "/";
const year = (r: Run) => r.started.slice(0, 4);
// Display order is a catalog preference, independent of benchmark outcomes.
const vendorOrder = ["OpenAI", "Google", "xAI"];
const familyOrder: Record<string, string[]> = {
  OpenAI: ["Luna", "Terra", "Sol", "Astra"],
  Google: ["Gemini Hydrogen", "Gemini Helium"],
};
function rank(list: string[], name: string) {
  const index = list.indexOf(name);
  return index < 0 ? list.length : index;
}
function byCapacity(a: Run, b: Run) {
  const families = familyOrder[a.company] ?? [];
  return (
    rank(vendorOrder, a.company) - rank(vendorOrder, b.company) ||
    a.company.localeCompare(b.company) ||
    rank(families, a.name) - rank(families, b.name) ||
    a.model.localeCompare(b.model, undefined, { numeric: true }) ||
    a.prompt.localeCompare(b.prompt) ||
    a.started.localeCompare(b.started) ||
    a.iteration - b.iteration
  );
}
const icons: Record<string, string[]> = {
  OpenAI: ["❋", "#80eac8"],
  Google: ["✦", "#81afff"],
  xAI: ["◩", "#e2ddff"],
};
let lib: Promise<string> | undefined;
function read(url: string) {
  return readStatic(url, (response) => response.text());
}
const assets = new Map<string, Promise<string>>();
function loadAsset(path?: string) {
  if (!path) return undefined;
  let pending = assets.get(path);
  if (!pending) {
    pending = readStatic("./" + path, (response) => response.blob())
      .then((blob) => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      })
      .catch((error) => {
        assets.delete(path);
        throw error;
      });
    assets.set(path, pending);
  }
  return pending;
}
// Shuffle only within a grid page, keeping the compared set unchanged.
// Keeping the seed in the URL preserves the presentation through a reveal.
function shuffled(rows: Run[], pageSize: number, seed: number) {
  const result = [...rows];
  let state = seed >>> 0;
  for (let start = 0; start < rows.length; start += pageSize) {
    for (
      let end = Math.min(start + pageSize, rows.length) - 1;
      end > start;
      end--
    ) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const i = start + Math.floor((state / 4294967296) * (end - start + 1));
      [result[end], result[i]] = [result[i], result[end]];
    }
  }
  return result;
}
const newSeed = () => String(1 + Math.floor(Math.random() * 4294967294));
function Live({
  restart,
  run,
  task,
  viewer = false,
  fixed = false,
}: {
  restart: (run: Run) => void;
  run: Run;
  task: Prompt;
  viewer?: boolean;
  fixed?: boolean;
}) {
  const game = Boolean(task.game || task.controls);
  async function load() {
    const [source, v, image] = await Promise.all([
      read(path(run) + "source.json"),
      (lib ??= read("./three.js").catch((error) => {
        lib = undefined;
        throw error;
      })),
      loadAsset(task.asset),
    ]);
    return frame(
      sourceText(JSON.parse(source), image),
      // The gallery adds input and error notices only during playback.
      v + runtimeNotice + (isGame(task) ? "\n;" + padBridge : ""),
      game,
      image,
      task.asset?.split("/").pop(),
    );
  }
  return (
    <Experiment
      id={run.id}
      viewer={viewer}
      game={game}
      fixed={fixed}
      restart={() => restart(run)}
      load={load}
    />
  );
}
function RunKit({
  task,
  run,
  models,
}: {
  task: Prompt;
  run: Run;
  models: Archive["progress"]["models"];
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const download = async () => {
    setBusy(true);
    setMessage("");
    try {
      const { downloadPrompt } = await import("./pack");
      await downloadPrompt(task, models, run);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Download failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button disabled={busy} onClick={download}>
        <Download size={15} />
        {busy ? "Checking files…" : "Download run"}
      </button>
      {message && <small role="alert">{message}</small>}
    </>
  );
}
const ga = import.meta.env.VITE_GA_ID;
function track() {
  if (!/^G-[A-Z0-9]+$/.test(ga) || navigator.doNotTrack === "1") return;
  const w = window as any;
  if (!w.dataLayer) {
    w.dataLayer = [];
    w.gtag = function () {
      w.dataLayer.push(arguments);
    };
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
    document.head.append(s);
    w.gtag("js", new Date());
    w.gtag("config", ga, { send_page_view: false });
  }
  w.gtag("event", "page_view", {
    page_location: location.href,
    page_title: document.title,
  });
}
function App({ runs, prompts, progress, reports }: Archive) {
  const [collapsed, collapse] = useState(false);
  const [extra, showFilters] = useState(false);
  const [split, setSplit] = useState(false);
  const [pad, showPad] = useState(false);
  const [peek, preview] = useState<{ initial: Run; rows: Run[] }>();
  const [restartIDs, setIDs] = useState<Record<string, number>>({});
  const restartOne = (r: Run) =>
    setIDs((t) => ({ ...t, [r.id]: (t[r.id] || 0) + 1 }));
  const byId = React.useMemo(
    () => new Map(prompts.map((p) => [p.id, p])),
    [prompts],
  );
  const bookmarks = useBookmarks(byId);
  const saved = useSavedViews(byId);
  const lookup = React.useMemo(
    () => new Map(runs.map((r) => [r.id, r])),
    [runs],
  );
  const ordered = React.useMemo(() => [...runs].sort(byCapacity), [runs]);
  const byPrompt = React.useMemo(() => {
    const result: Index = new Map();
    for (const r of ordered) {
      if (!result.has(r.prompt)) result.set(r.prompt, []);
      result.get(r.prompt)!.push(r);
    }
    return result;
  }, [ordered]);
  const [query, setQuery] = useState(location.search),
    [live, play] = useState<string[]>([]),
    [notice, say] = useState("");
  const q = new URLSearchParams(query),
    get = (k: string) => q.get(k) || "";
  function go(values: Record<string, string>, reset = false, replace = false) {
    const next = reset ? new URLSearchParams() : new URLSearchParams(query);
    next.delete("page");
    next.delete("detail");
    if (
      Object.keys(values).some(
        (k) => !["detail", "page", "arrange", "viewport"].includes(k),
      )
    )
      next.delete("arrange");
    preview(undefined);
    setSplit(false);
    if (reset || (values.tab && values.tab !== tab)) showFilters(false);
    if (
      !get("blind") &&
      ["grid", "prompt", "order", "family", "pick", "versus"].some(
        (k) => k in values,
      )
    )
      next.delete("mix");
    for (const [k, v] of Object.entries(values))
      v ? next.set(k, v) : next.delete(k);
    history[replace ? "replaceState" : "pushState"](
      {},
      "",
      location.pathname + "?" + next,
    );
    if (
      ((values.tab && values.tab !== get("tab")) ||
        (values.prompt && values.prompt !== get("prompt"))) &&
      !values.detail
    )
      window.scrollTo(0, 0);
    setQuery(location.search);
    // Looking up a prompt or checking shortcuts must not restart a game.
    const utility = ["find", "help", "prompt", "select"];
    if (
      reset ||
      !(
        utility.includes(values.detail) ||
        (utility.includes(get("detail")) &&
          !values.detail &&
          Object.keys(values).every((k) => k === "page"))
      )
    )
      play([]);
    say("");
  }
  useEffect(() => {
    const back = () => {
      preview(undefined);
      setSplit(false);
      showFilters(false);
      setQuery(location.search);
      play([]);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const tab = pages.find((t) => t === get("tab")) || pages[0],
    compare = tab === "Compare" || tab === "History";
  useEffect(() => {
    const active = document.querySelector<HTMLElement>("nav .on");
    if (active && active.parentElement) {
      const nav = active.parentElement;
      nav.scrollLeft =
        active.offsetLeft -
        nav.offsetLeft -
        (nav.clientWidth - active.offsetWidth) / 2;
    }
  }, [tab]);
  const earliest = React.useMemo(
    () =>
      new Map(
        prompts.map((p) => [p.id, firstResults(byPrompt.get(p.id) ?? [])]),
      ),
    [byPrompt, prompts],
  );
  const versions = React.useMemo(
    () => new Set(ordered.map((r) => r.model)),
    [ordered],
  );
  const chosen = unique(
    get("versus")
      .split(",")
      .filter((m) => versions.has(m)),
  ).slice(0, 9);
  const overlap =
    chosen.length > 1
      ? prompts.filter((p) => chosen.every((m) => earliest.get(p.id)!.has(m)))
      : [];
  const comparingModels = tab === "Compare" && overlap.length > 0;
  const library = comparingModels ? overlap : prompts;
  const prompt = library.find((p) => p.id === get("prompt")) || library[0];
  const task = (r: Run) => byId.get(r.prompt)!;
  const label = (r: Run) => task(r).name;
  const areaCounts = new Map<string, number>();
  for (const p of library)
    areaCounts.set(p.class, (areaCounts.get(p.class) ?? 0) + 1);
  const classes = orderedAreas([...areaCounts.keys()]);
  const category = compare
    ? prompt.class
    : classes.includes(get("class"))
      ? get("class")
      : "";
  const inClass = library.filter((p) => !category || p.class === category);
  const subclasses = unique(inClass.map((p) => p.subclass));
  const sub =
    subclasses.length === 1
      ? subclasses[0]
      : compare && get("subclass") !== prompt.subclass
        ? ""
        : get("subclass");
  const group = inClass.filter((p) => !sub || p.subclass === sub);
  const groupIds = new Set(group.map((p) => p.id));
  function choosePrompt(
    next: Prompt,
    subclass = sub,
    browse: keyof PromptGroups = "",
  ) {
    const pickedModels = selected.map((id) => lookup.get(id)?.model);
    const nextSelection = runs.filter(
      (r) => r.prompt === next.id && pickedModels.includes(r.model),
    );
    window.scrollTo({ top: 0 });
    go({
      tab: compare ? tab : "Compare",
      prompt: next.id,
      browse,
      subclass,
      pick: nextSelection.map((r) => r.id).join(","),
      model: runs.some((r) => r.prompt === next.id && r.model === get("model"))
        ? get("model")
        : "",
      company: runs.some(
        (r) => r.prompt === next.id && r.company === get("company"),
      )
        ? get("company")
        : "",
    });
  }
  function chooseClass(value: string) {
    if (compare)
      choosePrompt(
        library.find((p) => p.class === value)!,
        "",
      );
    else go({ class: value, subclass: "", challenge: "" });
  }
  function chooseSub(value: string) {
    if (!compare) go({ subclass: value, challenge: "" });
    else
      choosePrompt(
        !value || prompt.subclass === value
          ? prompt
          : inClass.find((p) => p.subclass === value)!,
        value,
      );
  }
  const layout =
    layouts.find((l) => l === get("grid")) ||
    (tab === "History" ? "2×1" : compare ? "2×2" : "3×2");
  const size = +layout[0] * +layout[2],
    blind = (compare || tab === "Explore") && get("blind") === "1";
  const metrics = tab === "Compare" && !blind && get("display") === "metrics";
  const fixed = get("viewport") === "960";
  const [epoch, restart] = useState(0);
  const mix = (compare || tab === "Explore") && get("mix");
  const selected = unique(get("pick").split(",").filter(Boolean));
  const matched = tab === "Statistics" && get("matched") === "1";
  const identical = React.useMemo(
    () => matchedIDs(lookup, prompts, progress),
    [lookup, prompts, progress],
  );
  const timingOverlap = React.useMemo(
    () => overlapPrompts(lookup, identical, browserWindows),
    [lookup, identical],
  );
  const excludeOverlap = matched && get("overlap") === "exclude";
  const gpt = !matched && get("family") === "gpt";
  const all = (compare ? (byPrompt.get(prompt.id) ?? []) : ordered).filter(
    (r) =>
      (compare || groupIds.has(r.prompt)) &&
      (!(tab === "Compare" || tab === "Explore") ||
        (!r.missing && !r.test?.errors)) &&
      (!gpt || /^gpt-/i.test(r.model)),
  );
  const fields: Record<string, (r: Run) => string> = {
    company: (r) => r.company,
    model: (r) => r.model,
    year,
    iteration: (r) => "Run " + r.iteration,
    effort: (r) => r.effort,
    variant: (r) =>
      r.variant ??
      (r.protocol === "draft-review-v1"
        ? "Standard review"
        : r.agent === "Chat completions"
          ? "Single response"
          : "Coding agent"),
  };
  const selectedModels = new Set(selected.map((id) => lookup.get(id)?.model));
  const activeFields = Object.entries(fields).filter(([k]) => get(k));
  const matchesRun = (r: Run) =>
    activeFields.every(([k, f]) => get(k) === f(r));
  const available = (p: Prompt) =>
    byPrompt
      .get(p.id)
      ?.some(
        (r) =>
          canPlay(r) &&
          (!gpt || /^gpt-/i.test(r.model)) &&
          (comparingModels
            ? chosen.includes(r.model)
            : selected.length
              ? selectedModels.has(r.model)
              : matchesRun(r)),
      );
  const ready = compare ? library.filter(available) : [];
  const groups: PromptGroups = {
    "": group,
    ready,
    games: ready.filter(isGame),
    complete: ready.filter((p) => tally(p, progress) === 4),
    saved: library.filter((p) => bookmarks.saved.has(p.id)),
  };
  const scope = get("browse") as keyof PromptGroups;
  const activeScope =
    Object.hasOwn(groups, scope) && groups[scope].includes(prompt) ? scope : "";
  const browsing = groups[activeScope];
  function movePrompt(delta: number) {
    choosePrompt(
      browsing[
        (browsing.indexOf(prompt) + delta + browsing.length) % browsing.length
      ],
      activeScope ? "" : sub,
      activeScope,
    );
  }
  let filtered = matched
    ? all.filter((r) => identical.has(r.id))
    : all.filter(matchesRun);
  if (comparingModels)
    filtered = all.filter(
      (r) =>
        chosen.includes(r.model) && earliest.get(r.prompt)?.get(r.model) === r,
    );
  else if (compare && selected.length)
    filtered = selected.flatMap((id) => all.filter((r) => r.id === id));

  if (!compare && get("challenge"))
    filtered = filtered.filter((r) => label(r) === get("challenge"));
  const beforeOverlap = filtered;
  if (excludeOverlap)
    filtered = filtered.filter((r) => !timingOverlap.has(r.prompt));
  const checkSelection =
    tab === "Statistics"
      ? filterChecks(filtered, get("checks"), matched)
      : null;
  if (checkSelection) filtered = checkSelection.rows;
  const overlapCount = matched
    ? filterChecks(
        beforeOverlap.filter((r) => timingOverlap.has(r.prompt)),
        get("checks"),
        true,
      ).selected
    : 0;
  const sorters: Record<string, (r: Run) => number> = {
    "Playable first": (r) => Number(!canPlay(r)),
    "Oldest first": (r) => Date.parse(r.started),
    "Lowest cost": (r) => r.cost ?? Infinity,
    "Highest cost": (r) => -(r.cost ?? -Infinity),
    "Fewest tokens": (r) => r.total ?? Infinity,
    "Fastest generation": (r) => r.seconds,
    "Newest first": (r) => -Date.parse(r.started),
  };
  const sort = sorters[get("order")];
  if (sort && Object.hasOwn(sorters, get("order")))
    filtered.sort((a, b) => sort(a) - sort(b) || byCapacity(a, b));
  else if (selected.length) filtered.sort(byCapacity);
  if (mix || blind)
    filtered = shuffled(filtered, size, (Number(mix) || 1) ^ Number(prompt.id));
  const natural = filtered;
  if (get("arrange")) filtered = arrangement(natural, get("arrange"), size);
  const count = Math.max(1, Math.ceil(filtered.length / size)),
    page = Math.max(1, Math.min(count, parseInt(get("page")) || 1)),
    shown = filtered.slice((page - 1) * size, page * size),
    original = natural.slice((page - 1) * size, page * size);
  const reorder = (from: number, to: number) => {
    const positions = shown.map((r) => original.indexOf(r) + 1);
    [positions[from], positions[to]] = [positions[to], positions[from]];
    const arrange = positions.every((v, i) => v === i + 1)
      ? ""
      : page + "-" + positions.join(".");
    go({ arrange, page: String(page) });
    play(live);
  };
  const move = useMoveCards(
    shown,
    reorder,
    [prompt.id, tab, page, layout, original.map((r) => r.id).join("/")].join(
      "|",
    ),
  );
  function chooseLayout(grid: string) {
    if (grid === layout) return;
    const nextSize = Number(grid[0]) * Number(grid[2]);
    const first = Math.max(natural.indexOf(shown[0]), 0);
    const nextPage = Math.floor(first / nextSize);
    const keep = natural.slice(nextPage * nextSize, (nextPage + 1) * nextSize);
    go({ grid, page: String(nextPage + 1) });
    play(live.filter((id) => keep.some((r) => r.id === id)));
  }
  const detail =
    blind && /^slot-[1-9]\d*$/.test(get("detail"))
      ? filtered[Number(get("detail").slice(5)) - 1]
      : lookup.get(get("detail"));
  const report =
    detail && !blind ? reports?.[detail.prompt + "/" + detail.iteration] : null;
  const playable = shown.filter(canPlay);
  const playing =
    playable.length > 0 && playable.every((r) => live.includes(r.id));
  useEffect(() => {
    document.title =
      (detail && !blind ? detail.model + " · " : "") +
      (compare ? prompt.name + " · " : "") +
      tab +
      " | Renderfolio";
    track();
  }, [query]);
  const picker = (
    field: string,
    title: string,
    options: string[],
    value = get(field),
    required = false,
  ) => (
    <select
      aria-label={title}
      value={value}
      onChange={(e) => {
        e.currentTarget.blur();
        go({
          [field]: e.target.value,
          ...(["grid", "order"].includes(field) ? {} : { pick: "" }),
          ...(field === "company" ? { model: "" } : {}),
        });
      }}
    >
      {!required && <option value="">{title}</option>}
      {options.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
  const modal = get("detail");
  const { screen, current: currentScreen, toggle, clear } = useScreen();
  React.useLayoutEffect(() => {
    if (screen === "grid") showFilters(false);
    document
      .querySelectorAll(".grid article")
      .forEach((card) => card.getAnimations().forEach((a) => a.cancel()));
  }, [screen, layout]);
  const matrix = compare || tab === "Explore";
  const sequence = filtered.filter(canPlay);
  const canSplit = compare && sequence.length > 1;
  const index = sequence.findIndex((r) => r.id === detail?.id);
  const returnLive = React.useRef<string | null>(null);
  const [returnCard, setReturnCard] = useState("");
  React.useLayoutEffect(() => {
    if (!returnCard || modal) return;
    // Removing a focused sandbox can leave the gallery without document focus.
    // Return it to the toolbar so the next gamepad press can reach the grid.
    document
      .querySelector<HTMLButtonElement>(".controller-toggle")
      ?.focus({ preventScroll: true });
    setReturnCard("");
  }, [returnCard, modal]);
  function open(r: Run) {
    returnLive.current = live.includes(r.id) ? r.id : null;
    const pageSize = tab === "Statistics" ? statsPageSize : size;
    const n = Math.max(1, Math.floor(filtered.indexOf(r) / pageSize) + 1);
    go(
      {
        detail: blind ? "slot-" + (filtered.indexOf(r) + 1) : r.id,
        page: String(n),
      },
      false,
      !!detail,
    );
  }
  function step(delta: number, from = index) {
    if (!sequence.length) return;
    const start = from >= 0 ? from : delta > 0 ? -1 : 0;
    open(sequence[(start + delta + sequence.length) % sequence.length]);
  }
  async function close() {
    if (currentScreen() === "viewer") {
      if (document.fullscreenElement?.matches(".stage"))
        await document.exitFullscreen().catch(() => {});
      clear();
    }
    if (detail && document.querySelector(".controller-toggle.connected"))
      setReturnCard(detail.id);
    go({ page: String(tab === "Statistics" ? statsPage : page) }, false, true);
    if (detail && returnLive.current === detail.id && shown.includes(detail))
      play([detail.id]);
    returnLive.current = null;
  }
  function viewport() {
    go({ viewport: fixed ? "" : "960", page: String(page) });
    play(live);
  }
  function family(square = false) {
    go({
      family: square || !gpt ? "gpt" : "",
      versus: "",
      company: "",
      model: "",
      pick: "",
      ...(square
        ? { grid: "2×2", year: "", iteration: "", effort: "", variant: "" }
        : {}),
    });
  }
  function focusCard() {
    const card = document.activeElement?.closest("article");
    return (
      playable.find((r) => r.id === card?.dataset.id) ??
      playable[0] ??
      sequence[0]
    );
  }
  function full(specific?: Run) {
    if (!detail) {
      const target = specific ?? focusCard();
      if (!target) return;
      flushSync(() => open(target));
    } else if (!canPlay(detail)) return;
    void toggle("viewer");
  }
  useEffect(() => {
    function key(k: string, shift = false, inside = false) {
      if (
        peek ||
        split ||
        document.querySelector(
          ".floating-panel:popover-open, .controller-panel:popover-open",
        )
      )
        return false;
      if (move.active && k === "Escape") {
        move.cancel();
        return true;
      }
      if (
        k === "Escape" &&
        currentScreen() &&
        !document.fullscreenElement &&
        (!modal || currentScreen() === "viewer")
      ) {
        clear();
        return true;
      }
      if (modal && !detail) return false;
      if (!modal && (k === "/" || k === "?")) {
        go({ detail: k === "/" ? "find" : "help", page: String(page) });
        return true;
      }
      if (metrics && !detail) {
        if (k === "[" || k === "]") {
          movePrompt(k === "[" ? -1 : 1);
          return true;
        }
        return false;
      }
      if (!matrix && !detail) return false;
      if (
        detail &&
        (task(detail).game || task(detail).controls) &&
        !shift &&
        !inside
      )
        return false;
      if (k === "r" && detail && canPlay(detail)) restartOne(detail);
      else if (k === "x" && detail) void close();
      else if (k === "f") {
        if (shift && !detail) void toggle("grid");
        else full();
      } else if (k === "ArrowRight" || k === "ArrowLeft") {
        if (!detail && !sequence.length) return false;
        if (!detail && playable.length)
          open(k === "ArrowRight" ? playable[0] : playable.at(-1)!);
        else step(k === "ArrowRight" ? 1 : -1);
      } else if (detail || inside) return false;
      else if (k === "g" && !blind) family(shift);
      else if (k === "b" && compare) bookmarks.toggle(prompt.id);
      else if (k === "s" && canSplit) setSplit(true);
      else if (k === "v") viewport();
      else if (k === "p" && playable.length)
        play(playing ? [] : playable.map((r) => r.id));
      else if ((k === "q" || k === " ") && playable.length) {
        const current = focusCard();
        if (current) preview({ initial: current, rows: sequence });
      } else if (k === "r" && live.length) restart((v) => v + 1);
      else if (compare && browsing.length > 1 && (k === "[" || k === "]"))
        movePrompt(k === "[" ? -1 : 1);
      else if (k === "l")
        chooseLayout(layouts[(layouts.indexOf(layout) + 1) % layouts.length]);
      else if (/^[1-9]$/.test(k) && shown[Number(k) - 1])
        open(shown[Number(k) - 1]);
      else return false;
      return true;
    }
    function onKey(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !e.altKey &&
        !e.repeat &&
        !modal &&
        !peek &&
        !split &&
        !e.isComposing &&
        !e.defaultPrevented
      ) {
        e.preventDefault();
        document
          .querySelector<HTMLElement>(".floating-panel:popover-open")
          ?.hidePopover();
        quickFind();
        return;
      }
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.repeat ||
        e.defaultPrevented ||
        e.isComposing
      )
        return;
      if (
        (e.target as HTMLElement)?.closest?.(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if (
        e.key === " " &&
        (e.target as HTMLElement)?.closest?.("button,a,summary")
      )
        return;
      if (key(e.key.length === 1 ? e.key.toLowerCase() : e.key, e.shiftKey))
        e.preventDefault();
    }
    function onMessage(e: MessageEvent) {
      const el = document.activeElement;
      if (
        document.querySelector(".controller-panel:popover-open") ||
        !(el instanceof HTMLIFrameElement) ||
        el.contentWindow !== e.source ||
        e.origin !== "null"
      )
        return;
      if (
        !["f", "x", "r", "ArrowLeft", "ArrowRight"].includes(
          e.data?.renderfolioKey,
        )
      )
        return;
      const game = el.dataset.game === "true";
      if (!detail) {
        const current = playable.find(
          (r) => r.id === el.closest("article")?.dataset.id,
        );
        if (!current) return;
        if (e.data.renderfolioKey === "r") {
          restartOne(current);
          return;
        }
        if (e.data.renderfolioKey === "x") {
          play(live.filter((id) => id !== current.id));
          return;
        }
        if (e.data.renderfolioKey === "f") {
          flushSync(() => open(current));
          void toggle("viewer");
          return;
        }
        step(
          e.data.renderfolioKey === "ArrowRight" ? 1 : -1,
          sequence.indexOf(current),
        );
        return;
      }
      key(e.data.renderfolioKey, game, true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMessage);
    };
  });
  const gameDetail = detail && (task(detail).game || task(detail).controls);
  const modifier = gameDetail ? "Shift + " : "";
  const swipe = useSwipe(step);
  const padButton = gameDetail && detail && canPlay(detail) && (
    <button
      className="pad-toggle"
      aria-label="Touch controls"
      title="Touch controls"
      aria-pressed={pad}
      onClick={() => showPad(!pad)}
    >
      <Hand size={18} />
      {screen !== "viewer" && "Touch controls"}
    </button>
  );
  const controllerGames = detail
    ? canPlay(detail) && isGame(task(detail))
      ? [detail]
      : []
    : matrix && !metrics && !modal && !peek && !split
      ? playable.filter((r) => isGame(task(r)))
      : [];
  const controller = controllerGames.length > 0 && (
    <Controller
      viewer={!!detail}
      initial={returnCard}
      touch={!!detail && pad}
      closeTouch={() => showPad(false)}
      games={controllerGames}
      live={live}
      title={label}
      label={(r) =>
        blind
          ? "Render " + (filtered.indexOf(r) + 1)
          : r.name + " · Run " + r.iteration
      }
      launch={open}
      fullscreen={full}
      browse={
        groups.games.length > 1 && groups.games.includes(prompt)
          ? (n) => {
              const games = groups.games;
              choosePrompt(
                games[
                  (games.indexOf(prompt) + n + games.length) % games.length
                ],
                "",
                "games",
              );
            }
          : undefined
      }
      step={(n) => {
        // A controller must be able to navigate back on a mixed Explore page.
        const games = sequence.filter((r) => isGame(task(r)));
        if (games.length > 1 && detail)
          open(
            games[(games.indexOf(detail) + n + games.length) % games.length],
          );
      }}
      restart={restartOne}
      close={(r) => {
        if (detail) void close();
        else {
          setReturnCard(r.id);
          play(live.filter((id) => id !== r.id));
        }
      }}
    />
  );
  const navigation = (
    <div className="viewer-nav">
      <button
        disabled={(sequence.length < 2 && index >= 0) || !sequence.length}
        aria-label="Previous result"
        title={modifier + "← · Previous result"}
        onClick={() => step(-1)}
      >
        <ChevronLeft size={18} />
      </button>
      <small aria-live="polite">
        {index < 0 ? "—" : index + 1} / {sequence.length}
      </small>
      <button
        disabled={(sequence.length < 2 && index >= 0) || !sequence.length}
        aria-label="Next result"
        title={modifier + "→ · Next result"}
        onClick={() => step(1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );

  const render = (r: Run, i: number) => {
    const [icon, color] = icons[r.company] || ["◆", "currentColor"];
    const on = live.includes(r.id);
    const repeated =
      !blind &&
      byPrompt
        .get(r.prompt)
        ?.some(
          (other) => other !== r && other.model === r.model && canPlay(other),
        );
    return (
      <article
        key={r.id}
        data-id={r.id}
        data-slot={i}
        style={{ order: i }}
        className={move.className(i)}
        aria-label={"Position " + (i + 1) + (blind ? "" : " · " + r.model)}
      >
        <div className="art">
          {!canPlay(r) ? (
            <button className="issue" onClick={() => open(r)}>
              <span>◇　{r.missing ? "No artifact" : "Script error"}</span>
              <small>{r.test?.firstError || r.interruption}</small>
              <small>View run ↗</small>
            </button>
          ) : on ? (
            <Live
              restart={restartOne}
              key={epoch + "." + (restartIDs[r.id] ?? 0)}
              task={task(r)}
              run={r}
              fixed={fixed}
            />
          ) : (
            <button
              className="poster"
              onClick={() => play([...live, r.id])}
              aria-label={"Play render " + (i + 1)}
            >
              <img loading="lazy" alt="" src={path(r) + "preview.jpg"} />
              <b>
                <Play size={19} fill="currentColor" strokeWidth={1.6} />
              </b>
            </button>
          )}
        </div>
        <div className="card-line">
          {move.grip(i)}
          <button
            className="info"
            title={
              "Open " +
              (blind ? "result" : r.model) +
              " and view details (" +
              (i + 1) +
              ")"
            }
            onClick={() => open(r)}
          >
            <b
              className="symbol"
              style={
                {
                  "--brand": blind ? "currentColor" : color,
                } as React.CSSProperties
              }
            >
              {blind ? "◇" : icon}
            </b>
            <strong>{blind ? "Render " + (i + 1) : r.name}</strong>
            {repeated && (
              <sup
                className="run-number"
                title={"Run " + r.iteration + " · " + fields.variant(r)}
              >
                #{r.iteration}
              </sup>
            )}
            {!blind && <CheckNotice run={r} />}
            {!blind && <span>{screen === "grid" ? r.model : r.company}</span>}
            {!blind && <em>{r.effort}</em>}
            <div className="price">{blind ? "Inspect ↗" : price(r)}</div>
          </button>
          {canPlay(r) && (
            <div className="art-controls">
              <button
                className="card-play"
                aria-label={(on ? "Stop card " : "Play card ") + (i + 1)}
                aria-pressed={on}
                onClick={() =>
                  play(on ? live.filter((id) => id !== r.id) : [...live, r.id])
                }
                title={on ? "Stop this render" : "Play this render"}
              >
                {on ? (
                  <Square size={13} fill="currentColor" />
                ) : (
                  <Play size={15} fill="currentColor" />
                )}
              </button>
              {on ? (
                <button
                  className="zoom"
                  aria-label={"Restart card " + (i + 1)}
                  title="Restart this experiment"
                  onClick={() => restartOne(r)}
                >
                  <RotateCcw size={16} />
                </button>
              ) : (
                <button
                  className="zoom"
                  aria-label={"Quick preview " + (i + 1)}
                  title="Quick preview (Q)"
                  onClick={() => preview({ initial: r, rows: sequence })}
                >
                  <ScanEye size={17} />
                </button>
              )}
              <button
                className="zoom"
                aria-label={"Fullscreen card " + (i + 1)}
                title="Open fullscreen (F)"
                onClick={() => full(r)}
              >
                <Maximize2 size={16} />
              </button>
            </div>
          )}
        </div>
        {!blind && (
          <div className="foot">
            <small className="version" title={r.model}>
              {r.model}
            </small>
            {(!r.interruption ||
              r.missing ||
              r.protocol === "benchmark-10m-v1") && (
              <small className="run-date">
                {r.variant ??
                  (r.protocol === "draft-review-v1"
                    ? "Draft + " + r.requestBudgets?.at(-1)?.stage
                    : r.agent === "Chat completions"
                      ? "Single response"
                      : "Run " + r.iteration)}{" "}
                {r.attempt && r.attempt > 1 ? " · Try " + r.attempt : ""} ·{" "}
                {r.started.slice(0, 10)}
              </small>
            )}
            <small className="run-usage">
              {r.interruption && !r.missing && (
                <span
                  className="limit"
                  title={r.interruption + " · saved artifact"}
                >
                  <CircleAlert
                    size={13}
                    aria-label={r.interruption + " · saved artifact"}
                  />
                  <span aria-hidden="true">{r.interruption}</span>
                </span>
              )}
              <Clock3 size={12} />
              {duration(r)} <i /> <Zap size={12} />
              {fmt(r.total)} tokens
              {r.partialUsage ? "*" : ""}
            </small>
          </div>
        )}
        {!compare && (
          <button
            className="caption"
            onClick={() => go({ prompt: r.prompt }, true)}
          >
            {label(r)} ↗
          </button>
        )}
      </article>
    );
  };
  const allPrompts = () => go({ tab: "Prompts", prompt: prompt.id }, true);
  const quickFind = () => go({ detail: "find", page: String(page) });
  const libraryPage = tab === "Prompts" || tab === "Progress";
  const subPicker = (
    <CatalogPicker
      label="Topic"
      value={sub}
      choose={chooseSub}
      icon={<Layers3 size={15} />}
      choices={[
        ...(subclasses.length === 1
          ? []
          : [{ value: "", label: "All topics" }]),
        ...subclasses.map((value) => ({ value, label: value })),
      ]}
    />
  );
  const classPicker = (
    <CatalogPicker
      label="Area"
      value={category}
      choose={chooseClass}
      icon={<Layers3 size={15} />}
      choices={[
        ...(compare ? [] : [{ value: "", label: "All areas" }]),
        ...areaOptions(classes, areaCounts),
      ]}
    />
  );
  const areas = (
    <>
      {classPicker}
      {category && subPicker}
    </>
  );
  const activeCount =
    activeFields.length +
    Number(!!get("challenge")) +
    Number(!!checkSelection?.scope);

  // Keep the last comparison and library page in this tab. Explicit links
  // to a prompt, model or filter take priority over this shortcut.
  const tabViews = React.useRef(new Map<string, Record<string, string>>());
  useEffect(() => {
    if (!modal && (tab === "Compare" || tab === "Prompts"))
      tabViews.current.set(tab, {
        ...Object.fromEntries(q),
        tab,
        prompt: prompt.id,
      });
  }, [tab, query]);
  function goTab(t: string) {
    showFilters(false);
    if (tab === t) {
      window.scrollTo({ top: 0 });
      return;
    }
    const last = tabViews.current.get(t);
    if (last) {
      go(last, true);
      return;
    }
    go(
      {
        tab: t,
        prompt: prompt.id,
        ...(compare && (t === "Compare" || t === "History")
          ? { subclass: sub, grid: layout }
          : {}),
      },
      true,
    );
  }
  const turnPage = (n: number) => {
    go({ page: String(n) });
    if (screen !== "grid")
      requestAnimationFrame(() => {
        const grid = document.querySelector(".grid");
        const bar = document.querySelector(".control-bar");
        if (grid && bar && grid.getBoundingClientRect().top < bar.clientHeight)
          window.scrollBy(
            0,
            grid.getBoundingClientRect().top - bar.clientHeight - 10,
          );
      });
  };
  const currentView = snapshot(q, prompt.id, layout, page);
  const closeLibrary = () =>
    document.getElementById("mobile-library")?.hidePopover();
  const queue = (
    <PromptQueue
      rows={browsing}
      prompt={prompt}
      byPrompt={byPrompt}
      choose={(next) => {
        closeLibrary();
        choosePrompt(next, activeScope ? "" : sub, activeScope);
      }}
    />
  );
  const savedViews = (
    <SavedViews
      saved={saved}
      prompts={byId}
      runs={lookup}
      restore={(values) => {
        closeLibrary();
        go({ ...values, tab: "Compare" }, true);
      }}
    />
  );
  const tabDescriptions: Record<string, string> = {
    Prompts: "Find a prompt, preview results or download its files.",
    Progress: progress.paused
      ? "First-iteration generation paused. Verified results remain available."
      : "One row per prompt. Only runs that pass browser checks are available to play.",
    Explore: "Browse individual renders by model, topic or run.",
    Models: "Choose models to compare on the same prompts.",
    Statistics: "Compare generation time, token usage and estimated API cost.",
  };
  const statsPage = Math.max(
    1,
    Math.min(
      Math.ceil(filtered.length / statsPageSize) || 1,
      parseInt(get("page")) || 1,
    ),
  );
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => say(""), 2400);
    return () => window.clearTimeout(id);
  }, [notice]);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      say("Link copied");
    } catch {
      say("Copy the URL from your address bar");
    }
  };

  return (
    <>
      <header>
        <button
          className="skip-gallery"
          onClick={() => document.getElementById("gallery-content")?.focus()}
        >
          Skip to content
        </button>
        <div className="mast">
          <a className="mark" href="./">
            <div className="logo" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            Renderfolio
          </a>
          <nav aria-label="Main">
            {[
              "Prompts",
              "Compare",
              ...(!["Prompts", "Compare"].includes(tab) ? [tab] : []),
            ].map((t) => (
              <button
                key={t}
                aria-current={tab === t ? "page" : undefined}
                className={tab === t ? "on" : ""}
                title={t === "Prompts" ? "Library" : t}
                aria-label={t === "Prompts" ? "Library" : t}
                onClick={() => goTab(t)}
              >
                <TabIcon name={t} />
                <span>{t === "Prompts" ? "Library" : t}</span>
                {t === "Progress" && !progress.paused && <i />}
              </button>
            ))}
          </nav>
          <div className="global-tools">
            <button
              aria-label="Keyboard shortcuts"
              className="help-button"
              title="Keyboard shortcuts (?)"
              onClick={() => go({ detail: "help", page: String(page) })}
            >
              <Keyboard size={18} />
            </button>
            <Appearance />
            <button
              className="site-jump"
              aria-label="All sections"
              popoverTarget="site-sections"
            >
              <Menu size={18} />
              <span>More</span>
            </button>
            <div
              className="floating-panel"
              id="site-sections"
              popover="auto"
              role="group"
              aria-label="Sections"
            >
              <div className="pop-title">
                <strong>Browse</strong>
                <button
                  aria-label="Close sections"
                  popoverTarget="site-sections"
                  popoverTargetAction="hide"
                >
                  <X size={17} />
                </button>
              </div>
              {pages.map((t) => (
                <button
                  key={t}
                  className="jump-item"
                  aria-current={t === tab ? "page" : undefined}
                  onClick={(e) => {
                    e.currentTarget.parentElement?.hidePopover();
                    goTab(t);
                  }}
                >
                  <TabIcon name={t} />
                  {t === "Prompts" ? "Library" : t}
                  <ChevronRight size={16} />
                </button>
              ))}
              <button
                className="jump-help"
                onClick={(e) => {
                  e.currentTarget.parentElement?.hidePopover();
                  go({ detail: "help", page: String(page) });
                }}
              >
                <Keyboard size={16} />
                Keyboard shortcuts
              </button>
              <a href={git} target="_blank" rel="noreferrer">
                GitHub <ArrowUpRight size={15} />
              </a>
            </div>
            <button
              aria-label="Search the library"
              title="Search the library (/)"
              onClick={quickFind}
            >
              <Search size={18} />
            </button>
            <a
              href={git}
              aria-label="Renderfolio on GitHub"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </header>
      <main
        className={[
          screen === "grid" ? "wide-grid" : "",
          compare ? "studio" : "archive",
          collapsed ? "collapsed" : "",
          blind ? "concealed" : "",
        ].join(" ")}
      >
        {compare && (
          <Sidebar
            prompts={library}
            prompt={prompt}
            bookmarks={bookmarks}
            showSaved={() =>
              go({ tab: "Prompts", saved: "1", prompt: prompt.id }, true)
            }
            classes={classes}
            areaCounts={areaCounts}
            group={group}
            byPrompt={byPrompt}
            chooseClass={chooseClass}
            choosePrompt={(p) =>
              choosePrompt(p, p.class === category ? sub : "")
            }
            subPicker={subPicker}
            queue={queue}
            savedViews={savedViews}
            browse={allPrompts}
            find={quickFind}
            matrix={progress}
          />
        )}
        <section className="content" id="gallery-content" tabIndex={-1}>
          {bookmarks.temporary && (
            <small role="status">
              Storage is unavailable. Bookmarks will only last in this tab.
            </small>
          )}
          <div className="headline">
            <div aria-hidden="true" className="panorama">
              <i />
              <i />
              <i />
            </div>
            <div className="crumbs">
              {compare ? (
                <>
                  <button
                    title="Toggle library"
                    className="side-toggle"
                    aria-label="Toggle library"
                    onClick={() => collapse(!collapsed)}
                  >
                    {collapsed ? (
                      <PanelLeft size={17} />
                    ) : (
                      <PanelLeftClose size={17} />
                    )}
                  </button>
                  <button
                    className="mobile-find"
                    popoverTarget="mobile-library"
                    aria-label="Browse library"
                  >
                    <Layers3 size={16} /> Library <ChevronDown size={13} />
                  </button>
                  <div
                    className="floating-panel"
                    id="mobile-library"
                    popover="auto"
                    role="group"
                    aria-label="Browse library"
                  >
                    <div className="pop-title">
                      <strong>Prompt library</strong>
                      <button
                        aria-label="Close library"
                        popoverTarget="mobile-library"
                        popoverTargetAction="hide"
                      >
                        <X size={17} />
                      </button>
                    </div>
                    {queue}
                    {classPicker}
                    {subPicker}
                    <button
                      className="browse-choice"
                      onClick={(e) => {
                        e.currentTarget.parentElement?.hidePopover();
                        quickFind();
                      }}
                    >
                      <Search size={16} />
                      Find a prompt
                    </button>
                    {savedViews}
                    <button
                      className="browse-choice"
                      onClick={() => {
                        closeLibrary();
                        allPrompts();
                      }}
                    >
                      All prompts
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <span className="eyebrow">
                    <span>Prompt </span>
                    {prompt.id}
                  </span>
                  <ChevronRight size={13} />
                  <span className="location">{prompt.subclass}</span>
                  {prompt.style && (
                    <>
                      <ChevronRight size={13} />
                      <span>{prompt.style}</span>
                    </>
                  )}
                  <PromptNav
                    groups={groups}
                    active={activeScope}
                    prompt={prompt}
                    choose={(next, scope) => {
                      if (next === prompt) {
                        go({
                          browse: scope,
                          page: String(page),
                          arrange: get("arrange"),
                        });
                        play(live);
                      } else choosePrompt(next, "", scope);
                    }}
                    move={movePrompt}
                  />
                </>
              ) : (
                <span className="eyebrow">
                  {prompts.length} prompts · {runs.length.toLocaleString()} runs
                  · {versions.size} models
                </span>
              )}
            </div>
            <div className="row hero-row">
              <h1>
                {compare ? prompt.name : tab === "Prompts" ? "Library" : tab}
              </h1>
              <div className="actions">
                {compare && (
                  <button
                    title="View prompt and files"
                    className="view-prompt"
                    aria-label="View prompt"
                    onClick={() => go({ detail: "prompt", page: String(page) })}
                  >
                    <FileText size={16} /> <span>View prompt</span>{" "}
                    {prompt.asset && <i />}
                  </button>
                )}
                {tab === "Compare" && (
                  <SaveView
                    active={saved.views.includes(currentView)}
                    toggle={() => saved.toggle(currentView)}
                  />
                )}
                {compare && (
                  <SaveButton prompt={prompt} bookmarks={bookmarks} current />
                )}
                <button
                  onClick={share}
                  title="Copy link"
                  aria-label={notice || "Share"}
                  className={notice ? "has-notice" : ""}
                >
                  {notice === "Link copied" ? (
                    <Check size={16} />
                  ) : (
                    <Share2 size={16} />
                  )}
                  <span>Share</span>
                </button>
              </div>
            </div>
            <p>{compare ? prompt.text.split("\n")[0] : tabDescriptions[tab]}</p>
          </div>
          {libraryPage ? (
            <LibraryPage
              prompts={prompts}
              bookmarks={bookmarks}
              pool={group}
              matrix={progress}
              byPrompt={byPrompt}
              lookup={lookup}
              get={get}
              go={go}
              filters={areas}
              preview={(rows) => preview({ initial: rows[0], rows })}
              progress={tab === "Progress"}
            />
          ) : tab === "Models" ? (
            <ModelBrowser
              ordered={ordered}
              tasks={byId}
              chosen={chosen}
              overlap={overlap}
              first={get("prompt")}
              layouts={layouts}
              layout={get("grid")}
              go={go}
            />
          ) : (
            <>
              {comparingModels && (
                <div className={"active-set" + (extra ? " active-open" : "")}>
                  <button
                    className="active-toggle"
                    aria-expanded={extra}
                    onClick={() => showFilters(!extra)}
                  >
                    {chosen.length} models · {overlap.length} shared prompts{" "}
                    <ChevronDown size={15} />
                  </button>
                  <strong>
                    {chosen.length} models · {overlap.length} shared prompts
                  </strong>
                  <span>First playable run per model</span>
                  <select
                    aria-label="Shared prompt"
                    value={prompt.id}
                    onChange={(e) =>
                      choosePrompt(byId.get(e.target.value)!, "")
                    }
                  >
                    {overlap.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} · {p.name}
                      </option>
                    ))}
                  </select>
                  {!blind && (
                    <button
                      onClick={() => go({ tab: "Models", prompt: prompt.id })}
                    >
                      Edit models
                    </button>
                  )}
                  <button
                    onClick={() =>
                      go(
                        { tab: "Compare", prompt: prompt.id, grid: layout },
                        true,
                      )
                    }
                  >
                    Show all
                  </button>
                </div>
              )}
              {tab === "Compare" && !blind && (
                <div className="workspace-bar">
                  <div
                    className="workspace-switch"
                    role="group"
                    aria-label="Comparison display"
                  >
                    {(["renders", "metrics"] as const).map((mode) => (
                      <button
                        key={mode}
                        aria-pressed={metrics === (mode === "metrics")}
                        onClick={() => {
                          if (metrics !== (mode === "metrics"))
                            go({
                              display: mode === "metrics" ? "metrics" : "",
                              page: String(page),
                              arrange: get("arrange"),
                            });
                        }}
                      >
                        {mode === "renders" ? (
                          <LayoutGrid size={15} />
                        ) : (
                          <Table2 size={15} />
                        )}{" "}
                        {mode === "renders" ? "Renders" : "Measurements"}
                      </button>
                    ))}
                  </div>
                  {!comparingModels && !selected.length && (
                    <CatalogPicker
                      label="Provider"
                      value={get("company")}
                      icon={<Building2 size={15} />}
                      choices={[
                        { value: "", label: "All providers" },
                        ...unique(all.map((r) => r.company)).map((value) => ({
                          value,
                          label: value,
                        })),
                      ]}
                      choose={(company) => go({ company, model: "", pick: "" })}
                    />
                  )}
                </div>
              )}
              {(!compare ||
                !!byPrompt.get(prompt.id)?.length ||
                screen === "grid") && (
                <div
                  className={
                    "tools control-bar" +
                    (matrix ? " matrix-bar" : " stats-bar") +
                    (extra && !blind ? " show-filters" : "")
                  }
                >
                  {!compare && <div className="area-filters">{areas}</div>}
                  {!blind && !matched && (
                    <button
                      className="filter-toggle"
                      aria-label="Filters"
                      aria-expanded={extra}
                      aria-controls="filter-drawer"
                      title="Filters and sorting"
                      aria-pressed={
                        extra || activeCount > 0 || !!selected.length
                      }
                      onClick={() => showFilters(!extra)}
                    >
                      <SlidersHorizontal size={17} /> <span>Filters</span>
                      {activeCount || selected.length || null}
                    </button>
                  )}
                  <div id="filter-drawer">
                    {matrix && !blind && !comparingModels && (
                      <button
                        className="preset"
                        aria-pressed={gpt}
                        title="GPT only (G) · GPT in 2×2 (Shift G)"
                        onClick={(e) => family(e.shiftKey)}
                      >
                        GPT only <kbd>G</kbd>
                      </button>
                    )}
                    {compare && !blind && !comparingModels && (
                      <button
                        className="choose-runs"
                        onClick={() =>
                          go({ detail: "select", page: String(page) })
                        }
                      >
                        <Layers3 size={15} />
                        Choose runs {selected.length || ""}
                      </button>
                    )}
                    {!blind && (
                      <label
                        className="sort-runs"
                        title={
                          "Sort by · " +
                          (mix ? "Shuffled" : get("order") || "Model capacity")
                        }
                      >
                        <ArrowDownWideNarrow size={17} />
                        {picker(
                          "order",
                          "Sort by",
                          [
                            ...(mix ? ["Shuffled"] : []),
                            "Model capacity",
                            ...Object.keys(sorters),
                          ],
                          mix ? "Shuffled" : get("order") || "Model capacity",
                          true,
                        )}
                      </label>
                    )}
                    {(!matrix || extra) &&
                      !matched &&
                      !comparingModels &&
                      !blind &&
                      !selected.length &&
                      Object.entries(fields).map(([k, f], i) =>
                        !get(k) &&
                        ["effort", "iteration", "year", "variant"].includes(
                          k,
                        ) &&
                        unique(all.map(f)).length < 2 ? null : (
                          <React.Fragment key={k}>
                            {picker(
                              k,
                              [
                                "All companies",
                                "All models",
                                "All years",
                                "All runs",
                                "All efforts",
                                "All variants",
                              ][i],
                              unique(
                                all
                                  .filter(
                                    (r) =>
                                      k !== "model" ||
                                      !get("company") ||
                                      get("company") === r.company,
                                  )
                                  .map(f),
                              ),
                            )}
                          </React.Fragment>
                        ),
                      )}
                    {!blind && (selected.length > 0 || activeCount > 0) && (
                      <button
                        className="reset-filters"
                        onClick={() =>
                          go(
                            {
                              tab,
                              prompt: prompt.id,
                              grid: layout,
                              class: compare ? "" : category,
                              subclass: sub,
                            },
                            true,
                          )
                        }
                      >
                        Reset
                      </button>
                    )}
                    {!compare &&
                      (!matrix || extra) &&
                      !blind &&
                      picker(
                        "challenge",
                        "All prompts",
                        group
                          .filter((p) => byPrompt.has(p.id))
                          .map((p) => p.name),
                      )}
                  </div>
                  <span className="push" />
                  {tab !== "Statistics" && !metrics && (
                    <>
                      {count > 1 && (
                        <div className="result-pager">
                          <button
                            aria-label="Previous"
                            title="Previous page of results"
                            disabled={page === 1}
                            onClick={() => turnPage(page - 1)}
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <small>
                            {(page - 1) * size + 1}–
                            {(page - 1) * size + shown.length} of{" "}
                            {filtered.length}
                          </small>
                          <button
                            aria-label="Next"
                            title="Next page of results"
                            disabled={page === count}
                            onClick={() => turnPage(page + 1)}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      )}
                      <LayoutChooser
                        layout={layout}
                        choose={chooseLayout}
                        fixed={fixed}
                        viewport={viewport}
                      />
                      {original.some((r, i) => r !== shown[i]) && (
                        <button
                          title="Restore original order"
                          aria-label="Reset arrangement"
                          onClick={() => {
                            go({ arrange: "", page: String(page) });
                            play(live);
                          }}
                        >
                          <Undo2 size={15} />
                        </button>
                      )}
                      <button
                        title="Fullscreen grid (Shift F)"
                        aria-label="Fullscreen grid"
                        onClick={() => toggle("grid")}
                      >
                        {screen === "grid" ? (
                          <Minimize2 size={16} />
                        ) : (
                          <Maximize2 size={16} />
                        )}
                      </button>
                      {fixed && (
                        <button
                          aria-pressed={fixed}
                          onClick={viewport}
                          title="Render each card at 960 × 540 (V)"
                          className="fixed-screen"
                          aria-label="Fixed viewport"
                        >
                          960×540
                        </button>
                      )}
                      {live.length > 0 && (
                        <button
                          className="restart-playing"
                          title="Restart playing cards (R)"
                          aria-label="Restart playing cards"
                          onClick={() => restart((v) => v + 1)}
                        >
                          <RotateCcw size={15} />
                        </button>
                      )}
                      {blind && (
                        <button
                          title="Shuffle again"
                          aria-label="Shuffle again"
                          onClick={() =>
                            go({ mix: newSeed(), page: String(page) })
                          }
                        >
                          <Shuffle size={15} />
                        </button>
                      )}
                      {!detail && controller}
                      {canSplit && (
                        <button
                          title="Compare two previews (S)"
                          className="split-action"
                          aria-label="Split view"
                          onClick={() => setSplit(true)}
                        >
                          <Columns2 size={17} />
                          <span>Split view</span>
                        </button>
                      )}
                      <button
                        className="blind-toggle"
                        title={
                          blind
                            ? "Reveal models"
                            : "Hide model names and shuffle"
                        }
                        aria-label={blind ? "Reveal" : "Blind"}
                        aria-pressed={blind}
                        onClick={() => {
                          go({
                            blind: blind ? "" : "1",
                            mix: blind ? String(mix || 1) : newSeed(),
                            arrange: blind ? get("arrange") : "",
                            page: String(page),
                          });
                          if (blind) play(live);
                        }}
                      >
                        {blind ? <Eye size={16} /> : <EyeOff size={16} />}
                        <span>{blind ? "Reveal" : "Blind"}</span>
                      </button>
                      <button
                        disabled={!playable.length}
                        className="play"
                        aria-label={playing ? "Stop all" : "Play all"}
                        onClick={() =>
                          play(playing ? [] : playable.map((r) => r.id))
                        }
                      >
                        {playing ? (
                          <Square size={13} fill="currentColor" />
                        ) : (
                          <Play size={14} fill="currentColor" />
                        )}
                        <span>{playing ? "Stop all" : "Play all"}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
              {tab === "Statistics" ? (
                <>
                  {checkSelection && (
                    <CheckPicker
                      selection={checkSelection}
                      matched={matched}
                      change={(checks) => go({ checks })}
                    />
                  )}
                  <Measurements
                    runs={filtered}
                    tasks={byId}
                    matrix={progress}
                    matched={matched}
                    overlapCount={overlapCount}
                    excludeOverlap={excludeOverlap}
                    toggleOverlap={() =>
                      go({ overlap: excludeOverlap ? "" : "exclude" })
                    }
                    toggle={() =>
                      go({
                        matched: matched ? "" : "1",
                        overlap: "",
                        company: "",
                        model: "",
                        pick: "",
                        year: "",
                        effort: "",
                        iteration: "",
                        variant: "",
                        family: "",
                      })
                    }
                  />
                  <details className="totals">
                    <summary>Totals by model</summary>
                    <div className="table">
                      <table>
                        <thead>
                          <tr>
                            {[
                              "Company",
                              "Model",
                              "Playable",
                              "Elapsed",
                              "Input",
                              "Cache reads",
                              "Output",
                              "Total tokens",
                              "Est. USD",
                              "Reported",
                              "Partial",
                              "Priced",
                            ].map((h) => (
                              <th key={h}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {unique(filtered.map((r) => r.model)).map((model) => {
                            const rows = filtered.filter(
                              (r) => r.model === model,
                            );
                            const sum = (
                              key:
                                | "input"
                                | "output"
                                | "cached"
                                | "total"
                                | "cost"
                                | "seconds",
                            ) =>
                              rows.every((r) => r[key] == null)
                                ? null
                                : rows.reduce((n, r) => n + (r[key] || 0), 0);
                            return (
                              <tr key={model}>
                                <td>{rows[0].company}</td>
                                <td>{model}</td>
                                <td>
                                  {rows.filter(canPlay).length} / {rows.length}
                                </td>
                                <td>{fmt(sum("seconds"))} s</td>
                                <td>{fmt(sum("input"))}</td>
                                <td>{fmt(sum("cached"))}</td>
                                <td>{fmt(sum("output"))}</td>
                                <td>{fmt(sum("total"))}</td>
                                <td>{fmt(sum("cost"))}</td>
                                <td>
                                  {rows.filter((r) => r.total != null).length} /{" "}
                                  {rows.length}
                                </td>
                                <td>
                                  {rows.filter((r) => r.partialUsage).length}
                                </td>
                                <td>
                                  {rows.filter((r) => r.cost != null).length} /{" "}
                                  {rows.length}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </details>
                  <div
                    className="table run-table"
                    role="region"
                    aria-label="Run statistics"
                    tabIndex={0}
                  >
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Model",
                            "Prompt and checks",
                            "Date",
                            "Run",
                            "Effort",
                            "Elapsed",
                            "Input",
                            "Cached",
                            "Output",
                            "Reasoning",
                            "Total",
                            "Est. USD",
                            "FPS",
                            "Errors",
                          ].map((k) => (
                            <th key={k}>{k}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {!filtered.length && (
                          <tr>
                            <td colSpan={14} className="checks-empty">
                              No results match these filters.
                              {checkSelection?.scope && (
                                <button onClick={() => go({ checks: "" })}>
                                  Clear interaction filter
                                </button>
                              )}
                            </td>
                          </tr>
                        )}
                        {filtered
                          .slice(
                            (statsPage - 1) * statsPageSize,
                            statsPage * statsPageSize,
                          )
                          .map((r) => (
                            <tr key={r.id}>
                              <td>
                                <button onClick={() => open(r)}>
                                  {r.model}
                                </button>
                              </td>
                              <td className="checked-prompt">
                                <div>
                                  <span>
                                    {label(r)}
                                    {!canPlay(r)
                                      ? " · " +
                                        (r.missing ? "No file" : "Error")
                                      : r.interruption
                                        ? " · Partial"
                                        : ""}
                                  </span>
                                  <CheckCell run={r} open={() => open(r)} />
                                </div>
                              </td>
                              <td>{r.started.slice(0, 10)}</td>
                              <td>
                                {r.iteration}
                                {r.attempt &&
                                  r.attempt > 1 &&
                                  " · Try " + r.attempt}
                              </td>
                              <td>{r.effort}</td>
                              <td>{duration(r)}</td>
                              {[
                                r.input,
                                r.cached,
                                r.output,
                                r.reasoning,
                                r.total,
                                r.cost,
                                r.test?.performanceReliable === false
                                  ? null
                                  : r.test?.fps,
                                r.test?.errors,
                              ].map((v, i) => (
                                <td key={i}>{fmt(v)}</td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="results-line end">
                    <Pager
                      page={statsPage}
                      count={Math.ceil(filtered.length / statsPageSize)}
                      change={(n) => {
                        go({ page: String(n) });
                        document.querySelector(".run-table")?.scrollIntoView();
                      }}
                    />
                  </div>
                </>
              ) : metrics ? (
                filtered.length > 0 && (
                  <RunMeasurements
                    rows={filtered}
                    open={open}
                    duration={duration}
                    price={price}
                    fmt={fmt}
                  />
                )
              ) : (
                <div
                  className={"grid" + (move.active ? " rearranging" : "")}
                  style={
                    {
                      "--n": +layout[0],
                      "--rows": +layout[2],
                    } as React.CSSProperties
                  }
                >
                  {original.map((r) => render(r, shown.indexOf(r)))}
                  {move.overlay}
                </div>
              )}
              {matrix && !metrics && count > 1 && (
                <div className="bottom-pager">
                  <small>
                    {(page - 1) * size + 1}–{(page - 1) * size + shown.length}{" "}
                    of {filtered.length} results
                  </small>
                  <Pager page={page} count={count} change={turnPage} />
                </div>
              )}
              {!filtered.length && (
                <div className="empty">
                  {compare && !byPrompt.get(prompt.id)?.length ? (
                    <>
                      <Glyph area={prompt.class} size={35} />
                      <h2>This prompt is ready to run</h2>
                      <p>
                        There are no verified results yet. Download its
                        instructions and inputs, or explore a completed
                        comparison.
                      </p>
                      <div className="actions">
                        <button onClick={() => go({ detail: "prompt" })}>
                          <Download size={16} /> Get prompt kit
                        </button>
                        {groups.complete.length > 0 && (
                          <button
                            className="surprise"
                            onClick={() =>
                              choosePrompt(
                                groups.complete[
                                  Math.floor(
                                    Math.random() * groups.complete.length,
                                  )
                                ],
                                "",
                                "complete",
                              )
                            }
                          >
                            <Shuffle size={15} /> Random complete set
                          </button>
                        )}
                        <button
                          onClick={() =>
                            go({ tab: "Prompts", status: "complete" }, true)
                          }
                        >
                          Complete comparisons
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>No results match these filters.</p>
                      <button
                        onClick={() => go({ tab, prompt: prompt.id }, true)}
                      >
                        Clear filters
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>
      {notice && !modal && (
        <div className="copy-notice" role="status">
          {notice}
        </div>
      )}
      <footer>
        {runs.length.toLocaleString()} runs · {versions.size} models · ≈
        estimated API cost · — unavailable ·{" "}
        {runs.some((r) => r.partialUsage) ? "* partial usage · " : ""}
        <a href="./?tab=Progress&updates=1">Release notes</a> ·{" "}
        <a href={git + "#methodology"}>Methodology ↗</a>
      </footer>
      {split && canSplit && (
        <SplitView
          rows={sequence}
          first={Math.max(0, sequence.indexOf(playable[0]))}
          title={prompt.name}
          blind={blind}
          close={() => setSplit(false)}
        />
      )}
      {peek && (
        <QuickPreview
          {...peek}
          blind={blind}
          close={() => preview(undefined)}
          label={label}
          launch={(r, expand) => {
            if (!matrix) {
              flushSync(() =>
                go({ tab: "Compare", prompt: r.prompt, detail: r.id }, true),
              );
              if (expand) void toggle("viewer");
            } else if (expand) full(r);
            else open(r);
          }}
        />
      )}
      {modal && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (currentScreen() === "viewer") void toggle("viewer");
            else close();
          }}
        >
          <div className="row dialog-top" {...(detail ? swipe : {})}>
            <h2>
              {detail
                ? blind
                  ? "Blind comparison"
                  : detail.model
                : modal === "find"
                  ? "Find a prompt"
                  : modal === "help"
                    ? "Keyboard shortcuts"
                    : modal === "select"
                      ? "Choose runs"
                      : prompt.name}
            </h2>
            {detail && navigation}
            <button className="dismiss" aria-label="Close" onClick={close}>
              Close <X size={16} />
            </button>
          </div>
          {modal === "find" ? (
            <Find
              prompts={library}
              bookmarks={bookmarks}
              byPrompt={byPrompt}
              matrix={progress}
              choose={(next) => choosePrompt(next, "")}
            />
          ) : modal === "help" ? (
            <div className="keys">
              {commands.map(([k, v]) => (
                <div key={k}>
                  <kbd>{k}</kbd>
                  {v}
                </div>
              ))}
              <p>
                Arrows wrap across pages in the current selection and skip
                unavailable scenes. In games and interactive tools, hold Shift
                for ← / →, F, R and X. Drag a card handle to switch positions,
                tap two handles or focus a handle and use the arrow keys. Swipe
                a preview or viewer toolbar to navigate.
              </p>
            </div>
          ) : detail ? (
            <>
              {!blind && detail.partialUsage && (
                <p>
                  Token counts and cost use the last recorded usage before the
                  time limit.
                </p>
              )}
              {!blind && detail.interruption && (
                <p>
                  {detail.interruption} ·{" "}
                  {detail.missing
                    ? "No HTML was saved."
                    : "This file was saved before the CLI stopped."}
                </p>
              )}
              {detail.test?.firstError && (
                <p>Runtime error · {detail.test.firstError}</p>
              )}
              {canPlay(detail) && (
                <div
                  className={screen === "viewer" ? "stage expanded" : "stage"}
                >
                  <Live
                    restart={restartOne}
                    viewer
                    task={task(detail)}
                    key={detail.id + "." + (restartIDs[detail.id] ?? 0)}
                    run={detail}
                  />
                  {gameDetail && pad && (
                    <TouchKeys
                      identity={detail.id + "." + (restartIDs[detail.id] ?? 0)}
                    />
                  )}
                  {screen === "viewer" && (
                    <div className="screen-bar" {...swipe}>
                      <strong>
                        {blind ? "Blind comparison" : detail.model}
                      </strong>
                      <span>{label(detail)}</span>
                      {navigation}
                      {controller}
                      {padButton}
                      <button
                        onClick={() => restartOne(detail)}
                        title={modifier + "R · Restart"}
                        aria-label="Restart fullscreen"
                      >
                        <RotateCcw size={17} />
                      </button>
                      <button
                        onClick={() => full()}
                        title={modifier + "F · Leave fullscreen"}
                        aria-label="Leave fullscreen"
                      >
                        <Minimize2 size={17} /> <kbd>{modifier}F</kbd>
                      </button>
                      <button
                        onClick={close}
                        title={modifier + "X · Close result"}
                        aria-label="Close result"
                      >
                        <X size={19} /> <kbd>{modifier}X</kbd>
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className="tools">
                {gameDetail && canPlay(detail) && (
                  <small>
                    Hold Shift for ← / →, F, R and X.{" "}
                    {controller && !pad
                      ? "Press Start on your controller to see this game’s controls."
                      : "Use the sliders in Touch controls to change the four action keys."}
                  </small>
                )}
                {canPlay(detail) && (
                  <>
                    <button onClick={() => full()}>
                      <Maximize2 size={16} /> Fullscreen <kbd>{modifier}F</kbd>
                    </button>
                    <button
                      aria-label="Restart result"
                      onClick={() => restartOne(detail)}
                    >
                      <RotateCcw size={15} /> Restart <kbd>{modifier}R</kbd>
                    </button>
                  </>
                )}
                {screen !== "viewer" && controller}
                {screen !== "viewer" && padButton}
                {!blind && canPlay(detail) && (
                  <RunKit
                    key={detail.id}
                    task={task(detail)}
                    run={detail}
                    models={progress.models}
                  />
                )}
                <button onClick={share}>{notice || "Share ↗"}</button>
                {report && (
                  <a
                    href={git + "/blob/main/docs/" + report}
                    target="_blank"
                    rel="noreferrer"
                    title="Open the comparison and measurements for this iteration"
                  >
                    Experiment report ↗
                  </a>
                )}
                {!blind && (
                  <a href={git + "/tree/main/public/runs/" + detail.id}>
                    {detail.missing ? "Record" : "Source"} ↗
                  </a>
                )}
              </div>
              {!blind && (
                <>
                  <InteractionChecks run={detail} key={detail.id} />
                  {detail.protocol === "draft-review-v1" && (
                    <p>
                      {detail.sharedDraft &&
                        "This review reused the standard draft. "}
                      Time and tokens cover the draft and the second request,
                      including a failed revision when the draft is displayed.
                    </p>
                  )}
                  {detail.protocol === "benchmark-10m-v1" && (
                    <details>
                      <summary>Ten-minute prompt and conditions</summary>
                      <p>
                        This separate iteration uses a ten-minute limit for
                        every model. Compare it with runs using the same
                        conditions.
                      </p>
                      <div className="prompt-text">{detail.promptText}</div>
                    </details>
                  )}
                  {detail.test?.performanceReliable === false && (
                    <p>
                      Frame-rate measurements are omitted because the browser
                      capture conditions are not comparable.
                    </p>
                  )}
                  {detail.estimate && (
                    <p>
                      Estimated API cost uses{" "}
                      <a href={"./prices-" + detail.estimate + ".json"}>
                        published token rates ↗
                      </a>
                      . Subscription charges can differ. Antigravity reports
                      cache reads separately from input and total.
                    </p>
                  )}
                  {detail.turnAcceptedSeconds != null && (
                    <p>
                      Times start when the recorder launches. Output reports can
                      arrive after the model has already generated tokens.
                    </p>
                  )}
                  <AttemptHistory run={detail} matrix={progress} />
                  <dl>
                    {Object.entries({
                      Harness: [detail.agent, detail.agentVersion]
                        .filter(Boolean)
                        .join(" "),
                      ...(detail.assetHash
                        ? {
                            "Input delivery":
                              detail.inputMode ?? "Local file reference",
                          }
                        : {}),
                      ...(detail.capture ? { Recorder: detail.capture } : {}),
                      ...(detail.usageReports
                        ? { "Usage reports": detail.usageReports }
                        : {}),
                      ...(detail.attempt ? { Attempt: detail.attempt } : {}),
                      ...(detail.workerLimit != null
                        ? { "Worker limit": detail.workerLimit }
                        : {}),
                      ...(detail.hostLoad1 != null
                        ? { "Host load at start (1 min)": detail.hostLoad1 }
                        : {}),
                      ...(detail.hostLoad1Max != null
                        ? {
                            "Highest sampled load (1 min)": detail.hostLoad1Max,
                          }
                        : {}),
                      ...(detail.hostCores != null
                        ? { "Logical cores": detail.hostCores }
                        : {}),
                      ...(detail.hostLoadOverride
                        ? { "Host-load guard": "Overridden" }
                        : {}),
                      "Time limit": detail.limitSeconds
                        ? detail.limitSeconds + " s"
                        : "Uncapped",
                      Company: detail.company,
                      Run: detail.iteration,
                      Effort: detail.effort,
                      "UTC start": detail.started.slice(0, 19),
                      "Agent elapsed": detail.seconds + " s",
                      ...(detail.wallSeconds != null
                        ? {
                            [detail.wallSecondsEstimated
                              ? "Wall elapsed (estimated)"
                              : "Wall elapsed"]: detail.wallSeconds + " s",
                          }
                        : {}),
                      ...(detail.wallClockAdjusted
                        ? {
                            "Wall clock":
                              "Moved backward; duration unavailable",
                          }
                        : {}),
                      ...(detail.timingNote
                        ? { "Timing note": detail.timingNote }
                        : timingGap(detail) != null && timingGap(detail)! > 5
                          ? {
                              "Timing note":
                                "Wall and recorder elapsed differ by " +
                                timingGap(detail)!.toFixed(2) +
                                " s; sleep or clock changes may affect comparison.",
                            }
                          : {}),
                      ...(detail.turnAcceptedSeconds != null
                        ? {
                            "CLI accepted turn":
                              detail.turnAcceptedSeconds + " s",
                          }
                        : {}),
                      ...(detail.firstUsageSeconds != null
                        ? {
                            "First output report":
                              detail.firstUsageSeconds + " s",
                            "Last output report":
                              detail.lastUsageSeconds + " s",
                          }
                        : {}),
                      ...(detail.firstOutput != null
                        ? { "First output": detail.firstOutput + " s" }
                        : {}),
                      "Final file saved":
                        detail.savedSeconds == null
                          ? "—"
                          : detail.savedSeconds + " s",
                      Input: fmt(detail.input),
                      Cached: fmt(detail.cached),
                      Output: fmt(detail.output),
                      Reasoning: fmt(detail.reasoning),
                      Total: fmt(detail.total),
                      "Est. API cost": price(detail),
                      [detail.agent === "Chat completions"
                        ? "Requests"
                        : "Tool calls"]: fmt(detail.calls),
                      ...(detail.protocol === "draft-review-v1"
                        ? {
                            Variant: fields.variant(detail),
                            "Displayed version": detail.selectedStage,
                            "Output limits": detail.requestBudgets
                              ?.map((b) => fmt(b.tokenLimit))
                              .join(" / "),
                            "Reasoning limits": detail.requestBudgets
                              ?.map((b) => fmt(b.thinkingBudget))
                              .join(" / "),
                          }
                        : {}),
                      HTML: fmt(detail.bytes) + " bytes",
                      Lines: detail.lines,
                      [detail.test?.visibleMs != null
                        ? "Scene visible"
                        : "Canvas visible"]:
                        fmt(detail.test?.visibleMs ?? detail.test?.canvasMs) +
                        " ms",
                      "Page errors": fmt(detail.test?.errors),
                      ...(detail.test?.captureMode
                        ? { "Capture mode": detail.test.captureMode }
                        : {}),
                      ...(detail.test?.audio
                        ? {
                            "Audio output": detail.test.audio.checked
                              ? "Passed"
                              : "Not tested",
                            "Audio stop": detail.test.audio.stopChecked
                              ? "Passed"
                              : "Not tested",
                          }
                        : {}),
                      "FPS (sample)":
                        detail.test?.performanceReliable === false
                          ? "Not comparable"
                          : fmt(detail.test?.fps),
                      "Minimum FPS":
                        detail.test?.performanceReliable === false
                          ? "Not comparable"
                          : fmt(detail.test?.minFps),
                      "Draws / frame": fmt(detail.test?.draws),
                      "Triangles / frame": fmt(detail.test?.triangles),
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </>
          ) : modal === "select" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const ids = new FormData(e.currentTarget).getAll("runs");
                go(
                  {
                    tab,
                    prompt: prompt.id,
                    grid: layout,
                    order: get("order"),
                    subclass: sub,
                    pick: ids.join(","),
                  },
                  true,
                );
              }}
            >
              {all.map((r) => (
                <label key={r.id}>
                  <input
                    type="checkbox"
                    name="runs"
                    value={r.id}
                    defaultChecked={selected.includes(r.id)}
                  />
                  {r.model} · {r.started.slice(0, 10)} · Run {r.iteration} ·{" "}
                  {r.effort}
                </label>
              ))}
              <button className="play">Compare selected</button>
            </form>
          ) : (
            <PromptPanel
              key={prompt.id}
              p={prompt}
              matrix={progress}
              git={git}
              reports={blind ? undefined : reports}
              iterations={filtered
                .filter((r) => r.prompt === prompt.id)
                .map((r) => r.iteration)}
            />
          )}
        </dialog>
      )}
    </>
  );
}
Promise.all([read("./catalog.json"), read("./progress.json")])
  .then(([data, matrix]) =>
    root.render(<App {...JSON.parse(data)} progress={JSON.parse(matrix)} />),
  )
  .catch(() => root.render(<p>Archive could not load. Please refresh.</p>));

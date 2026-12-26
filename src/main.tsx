import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { commands, useScreen } from "./controls";
import { createRoot } from "react-dom/client";
import { frame } from "./frame";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  EyeOff,
  FileText,
  Grid2X2,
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
  SlidersHorizontal,
  Square,
  Zap,
} from "lucide-react";
import {
  Sidebar,
  PromptPanel,
  Find,
  LibraryPage,
  Pager,
  Glyph,
  tally,
  type Index,
} from "./library";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import "./style.css";
import { type Run, type Prompt, type Archive } from "./types";
const git = "https://github.com/dmoliveira/renderfolio";
const pages = [
  "Compare",
  "Explore",
  "Prompts",
  "Models",
  "Statistics",
  "History",
  "Progress",
];
const layouts = ["2×1", "2×2", "3×2", "2×3", "3×3"];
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
async function read(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw Error(url);
  return r.text();
}
const assets = new Map<string, Promise<string>>();
function loadAsset(path?: string) {
  if (!path) return undefined;
  let pending = assets.get(path);
  if (!pending) {
    pending = fetch("./" + path)
      .then(async (response) => {
        if (!response.ok) throw Error(path);
        const blob = await response.blob();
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
function Live({
  run,
  task,
  viewer = false,
}: {
  run: Run;
  task: Prompt;
  viewer?: boolean;
}) {
  const [html, set] = useState("");
  const game = Boolean(task.game || task.controls),
    asset = task.asset;
  useEffect(() => {
    let active = true;
    Promise.all([
      read(path(run) + "source.json"),
      (lib ??= read("./three.js")),
      loadAsset(asset),
    ])
      .then(([source, v, image]) => {
        if (active)
          set(
            frame(JSON.parse(source), v, game, image, asset?.split("/").pop()),
          );
      })
      .catch(() => set("Unable to load render."));
    return () => {
      active = false;
    };
  }, [run, game, asset]);
  return (
    <iframe
      data-game={game}
      className={asset && task.game && !viewer ? "sprite-game" : undefined}
      name={viewer ? "viewer" : undefined}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      title="Interactive render"
      onLoad={(e) => {
        if (viewer && game && html) e.currentTarget.focus();
      }}
      srcDoc={html}
    />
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
function App({ runs, prompts, progress }: Archive) {
  const [collapsed, collapse] = useState(false);
  const [extra, showFilters] = useState(false);
  const byId = React.useMemo(
    () => new Map(prompts.map((p) => [p.id, p])),
    [prompts],
  );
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
    play([]);
    say("");
  }
  useEffect(() => {
    const back = () => {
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
  const prompt = byId.get(get("prompt")) || prompts[0];
  const task = (r: Run) => byId.get(r.prompt)!;
  const label = (r: Run) => task(r).name;
  const classes = unique(prompts.map((p) => p.class));
  const category = compare
    ? prompt.class
    : classes.includes(get("class"))
      ? get("class")
      : "";
  const inClass = prompts.filter((p) => !category || p.class === category);
  const subclasses = unique(inClass.map((p) => p.subclass));
  const sub =
    subclasses.length === 1
      ? subclasses[0]
      : compare && get("subclass") !== prompt.subclass
        ? ""
        : get("subclass");
  const group = inClass.filter((p) => !sub || p.subclass === sub);
  const groupIds = new Set(group.map((p) => p.id));
  const taskIndex = group.indexOf(prompt);
  function choosePrompt(next: Prompt, subclass = sub) {
    const pickedModels = selected.map((id) => lookup.get(id)?.model);
    const nextSelection = runs.filter(
      (r) => r.prompt === next.id && pickedModels.includes(r.model),
    );
    window.scrollTo({ top: 0 });
    go({
      tab: compare ? tab : "Compare",
      prompt: next.id,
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
  function movePrompt(delta: number) {
    choosePrompt(group[(taskIndex + delta + group.length) % group.length]);
  }
  function chooseClass(value: string) {
    if (compare)
      choosePrompt(
        prompts.find((p) => p.class === value)!,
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
    blind = get("blind") === "1";
  const selected = unique(get("pick").split(",").filter(Boolean));
  const gpt = get("family") === "gpt";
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
  let filtered = all.filter((r) =>
    Object.entries(fields).every(([k, f]) => !get(k) || get(k) === f(r)),
  );
  if (compare && selected.length)
    filtered = selected.flatMap((id) => all.filter((r) => r.id === id));
  const canPlay = (r: Run) => !r.missing && !r.test?.errors;

  if (!compare && get("challenge"))
    filtered = filtered.filter((r) => label(r) === get("challenge"));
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
  const count = Math.max(1, Math.ceil(filtered.length / size)),
    page = Math.max(1, Math.min(count, Number(get("page")) || 1)),
    shown = filtered.slice((page - 1) * size, page * size);
  const detail = lookup.get(get("detail"));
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
  const { screen, toggle, clear } = useScreen();
  const matrix = compare || tab === "Explore";
  const sequence = filtered.filter(canPlay);
  const index = sequence.findIndex((r) => r.id === detail?.id);
  function open(r: Run) {
    const n = Math.floor(filtered.indexOf(r) / size) + 1;
    go({ detail: r.id, page: String(n) }, false, !!detail);
  }
  function step(delta: number, from = index) {
    if (!sequence.length) return;
    const start = from >= 0 ? from : delta > 0 ? -1 : 0;
    open(sequence[(start + delta + sequence.length) % sequence.length]);
  }
  async function close() {
    if (screen === "viewer") {
      if (document.fullscreenElement?.matches(".stage"))
        await document.exitFullscreen().catch(() => {});
      clear();
    }
    go({ page: String(page) }, false, true);
  }
  function family(square = false) {
    go({
      family: square || !gpt ? "gpt" : "",
      company: "",
      model: "",
      pick: "",
      ...(square
        ? { grid: "2×2", year: "", iteration: "", effort: "", variant: "" }
        : {}),
    });
  }
  function full() {
    if (!detail) {
      const card = document.activeElement?.closest("article");
      const target =
        playable.find((r) => r.id === card?.dataset.id) ??
        playable[0] ??
        sequence[0];
      if (!target) return;
      flushSync(() => open(target));
    } else if (!canPlay(detail)) return;
    void toggle("viewer");
  }
  useEffect(() => {
    function key(k: string, shift = false, inside = false) {
      if (k === "Escape" && screen && !document.fullscreenElement) {
        clear();
        return true;
      }
      if (modal && !detail) return false;
      if (!modal && k === "/") {
        go({ detail: "find", page: String(page) });
        return true;
      }
      if (!matrix && !detail) return false;
      if (
        detail &&
        (task(detail).game || task(detail).controls) &&
        !shift &&
        !inside
      )
        return false;
      if (k === "x" && detail) void close();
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
      else if (compare && group.length > 1 && (k === "[" || k === "]"))
        movePrompt(k === "[" ? -1 : 1);
      else if (k === "l")
        go({ grid: layouts[(layouts.indexOf(layout) + 1) % layouts.length] });
      else if (k === "?") go({ detail: "help", page: String(page) });
      else if (/^[1-9]$/.test(k) && shown[Number(k) - 1])
        open(shown[Number(k) - 1]);
      else return false;
      return true;
    }
    function onKey(e: KeyboardEvent) {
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
      if (key(e.key.length === 1 ? e.key.toLowerCase() : e.key, e.shiftKey))
        e.preventDefault();
    }
    function onMessage(e: MessageEvent) {
      const el = document.activeElement;
      if (
        !(el instanceof HTMLIFrameElement) ||
        el.contentWindow !== e.source ||
        e.origin !== "null"
      )
        return;
      if (
        !["f", "x", "ArrowLeft", "ArrowRight"].includes(e.data?.renderfolioKey)
      )
        return;
      const game = el.dataset.game === "true";
      if (game && !detail) {
        const current = playable.find(
          (r) => r.id === el.closest("article")?.dataset.id,
        );
        if (!current) return;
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
  const navigation = (
    <div className="viewer-nav">
      <button
        disabled={(sequence.length < 2 && index >= 0) || !sequence.length}
        aria-label="Previous result"
        title={modifier + "← · Previous result"}
        onClick={() => step(-1)}
      >
        ←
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
        →
      </button>
    </div>
  );

  const render = (r: Run, i: number) => {
    const [icon, color] = icons[r.company] || ["◆", "#fff"];
    const on = live.includes(r.id);
    return (
      <article key={r.id} data-id={r.id}>
        <div className="art">
          {!canPlay(r) ? (
            <button className="issue" onClick={() => open(r)}>
              <span>◇　{r.missing ? "No artifact" : "Script error"}</span>
              <small>{r.test?.firstError || r.interruption}</small>
              <small>View run ↗</small>
            </button>
          ) : on ? (
            <Live task={task(r)} run={r} />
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
          <button
            disabled={!canPlay(r)}
            className="num"
            onClick={() =>
              play(on ? live.filter((x) => x !== r.id) : [...live, r.id])
            }
          >
            {on ? "■ Stop" : String(i + 1).padStart(2, "0")}
          </button>
          {!blind && <small className="version">{r.model}</small>}
          <button
            className="zoom"
            aria-label="Expand render"
            onClick={() => open(r)}
          >
            <Maximize2 size={15} />
          </button>
        </div>
        <button className="info" onClick={() => open(r)}>
          <b className="symbol" style={{ color: blind ? "white" : color }}>
            {blind ? "◇" : icon}
          </b>
          <strong>{blind ? "Render " + (i + 1) : r.name}</strong>
          {!blind && <span>{r.company}</span>}
          {!blind && <em>{r.effort}</em>}
          <div className="price">{blind ? "Inspect ↗" : price(r)}</div>
        </button>
        {!blind && (
          <div className="foot">
            <small>
              <Clock3 size={12} />
              {duration(r)} <i /> <Zap size={12} />
              {fmt(r.total)} tokens
              {r.partialUsage ? "*" : ""}
            </small>
            <small>
              {r.variant ??
                (r.protocol === "draft-review-v1"
                  ? "Draft + " + r.requestBudgets?.at(-1)?.stage
                  : r.agent === "Chat completions"
                    ? "Single response"
                    : "Run " + r.iteration)}{" "}
              {r.attempt && r.attempt > 1 ? " · Try " + r.attempt : ""} ·{" "}
              {r.started.slice(0, 10)}
            </small>
          </div>
        )}
        {r.interruption && !r.missing && (
          <div className="warning">{r.interruption} · saved artifact</div>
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
  const quickFind = () => go({ detail: "find", page: String(page) });
  const libraryPage = tab === "Prompts" || tab === "Progress";
  const subPicker = (
    <select
      aria-label="Subclass"
      value={sub}
      onChange={(e) => {
        e.currentTarget.blur();
        chooseSub(e.target.value);
      }}
    >
      {subclasses.length !== 1 && <option value="">All topics</option>}
      {subclasses.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
  const areas = (
    <>
      <select
        aria-label="Class"
        value={category}
        onChange={(e) => chooseClass(e.target.value)}
      >
        <option value="">All areas</option>
        {classes.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      {category && subPicker}
    </>
  );
  const activeCount =
    Object.keys(fields).filter((k) => get(k)).length +
    Number(!!get("challenge"));

  const goTab = (t: string) =>
    go(
      {
        tab: t,
        prompt: prompt.id,
        ...(t === "Compare" || t === "History"
          ? { subclass: sub, grid: layout }
          : {}),
      },
      true,
    );
  const tabDescriptions: Record<string, string> = {
    Prompts:
      "Browse the complete briefs, download their inputs and compare implementations.",
    Progress:
      "One row per prompt. Only runs that pass browser checks are available to play.",
    Explore:
      "Browse individual results across prompts, models and run conditions.",
    Models: "Choose a model to explore its implementations across the archive.",
    Statistics: "Compare generation time, token usage and estimated API cost.",
  };
  const statsPage = Math.max(
    1,
    Math.min(Math.ceil(filtered.length / 75) || 1, parseInt(get("page")) || 1),
  );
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
            {pages.map((t) => (
              <button
                key={t}
                aria-current={tab === t ? "page" : undefined}
                className={tab === t ? "on" : ""}
                onClick={() => goTab(t)}
              >
                {t}
                {t === "Progress" && <i />}
              </button>
            ))}
          </nav>
          <div className="global-tools">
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
        ].join(" ")}
      >
        {compare && (
          <Sidebar
            prompts={prompts}
            prompt={prompt}
            classes={classes}
            group={group}
            byPrompt={byPrompt}
            chooseClass={chooseClass}
            choosePrompt={(p) => choosePrompt(p)}
            subPicker={subPicker}
            browse={() => goTab("Prompts")}
            find={quickFind}
            matrix={progress}
          />
        )}
        <section className="content">
          <div className="headline">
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
                  <button className="mobile-find" onClick={quickFind}>
                    <Menu size={17} /> Library
                  </button>
                  <span className="eyebrow">Prompt {prompt.id}</span>
                  <ChevronRight size={13} />
                  <span className="location">{prompt.subclass}</span>
                  {prompt.style && (
                    <>
                      <ChevronRight size={13} />
                      <span>{prompt.style}</span>
                    </>
                  )}
                  <div className="prompt-nav">
                    <button
                      aria-label="Previous prompt"
                      title="Previous prompt ["
                      disabled={group.length < 2}
                      onClick={() => movePrompt(-1)}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <small>
                      {taskIndex + 1} / {group.length}
                    </small>
                    <button
                      aria-label="Next prompt"
                      title="Next prompt ]"
                      disabled={group.length < 2}
                      onClick={() => movePrompt(1)}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </>
              ) : (
                <span className="eyebrow">
                  {prompts.length} prompts　·　{runs.length.toLocaleString()}{" "}
                  runs　·　{unique(runs.map((r) => r.model)).length} models
                </span>
              )}
            </div>
            <div className="row hero-row">
              <h1>{compare ? prompt.name : tab}</h1>
              <div className="actions">
                {compare && (
                  <button
                    onClick={() => go({ detail: "prompt", page: String(page) })}
                  >
                    <FileText size={15} /> View prompt {prompt.asset && <i />}
                  </button>
                )}
                <button onClick={share} title="Copy link">
                  <Share2 size={15} />
                  {notice || "Share"}
                </button>
              </div>
            </div>
            <p>{compare ? prompt.text.split("\n")[0] : tabDescriptions[tab]}</p>
            {compare && <div className="mobile-areas">{areas}</div>}
          </div>
          {libraryPage ? (
            <LibraryPage
              prompts={prompts}
              pool={group}
              matrix={progress}
              byPrompt={byPrompt}
              lookup={lookup}
              get={get}
              go={go}
              filters={areas}
              progress={tab === "Progress"}
            />
          ) : tab === "Models" ? (
            <div className="shelf">
              {unique(ordered.map((r) => r.model)).map((m) => {
                const matches = runs.filter((r) => r.model === m),
                  r = matches[0];
                return (
                  <article key={m}>
                    <small>
                      {r.company} / {r.agent}
                    </small>
                    <h2>{m}</h2>
                    <button
                      onClick={() => go({ tab: "Explore", model: m }, true)}
                    >
                      Explore {matches.length} runs ↗
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <>
              <div
                className={"tools control-bar" + (extra ? " show-filters" : "")}
              >
                {!compare && areas}
                {matrix && !blind && (
                  <button
                    className="filter-toggle"
                    aria-pressed={extra || activeCount > 0}
                    onClick={() => showFilters(!extra)}
                  >
                    <SlidersHorizontal size={15} /> Filters{" "}
                    {activeCount || null}
                  </button>
                )}
                {matrix && !blind && (
                  <button
                    className="preset"
                    aria-pressed={gpt}
                    title="GPT only (G) · GPT in 2×2 (Shift G)"
                    onClick={(e) => family(e.shiftKey)}
                  >
                    GPT only <kbd>G</kbd>
                  </button>
                )}
                {(!matrix || extra) &&
                  !blind &&
                  !selected.length &&
                  Object.entries(fields).map(([k, f], i) =>
                    !get(k) &&
                    ["effort", "iteration", "year", "variant"].includes(k) &&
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
                {compare && !blind && (
                  <button
                    onClick={() => go({ detail: "select", page: String(page) })}
                  >
                    <Layers3 size={15} />
                    Choose runs {selected.length || ""}
                  </button>
                )}
                {(selected.length > 0 ||
                  Object.keys(fields).some((k) => get(k))) && (
                  <button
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
                    group.filter((p) => byPrompt.has(p.id)).map((p) => p.name),
                  )}
                {!blind &&
                  picker(
                    "order",
                    "Sort by",
                    ["Model capacity", ...Object.keys(sorters)],
                    get("order") || "Model capacity",
                    true,
                  )}
                <span className="push" />
                {tab !== "Statistics" && (
                  <>
                    {count > 1 && (
                      <>
                        <button
                          aria-label="Previous"
                          disabled={page === 1}
                          onClick={() => go({ page: String(page - 1) })}
                        >
                          ‹
                        </button>
                        <small>
                          {page} / {count}
                        </small>
                        <button
                          aria-label="Next"
                          disabled={page === count}
                          onClick={() => go({ page: String(page + 1) })}
                        >
                          ›
                        </button>
                      </>
                    )}
                    <span className="layout">
                      <Grid2X2 size={15} />
                      {picker("grid", "Grid", layouts, layout, true)}
                    </span>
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
                    <button
                      title="Keyboard shortcuts (?)"
                      className="help-button"
                      aria-label="Keyboard shortcuts"
                      onClick={() => go({ detail: "help", page: String(page) })}
                    >
                      <Keyboard size={16} />
                    </button>
                    <button
                      aria-pressed={blind}
                      onClick={() =>
                        go({ blind: blind ? "" : "1", page: String(page) })
                      }
                    >
                      {blind ? <Eye size={16} /> : <EyeOff size={16} />}
                      {blind ? "Reveal" : "Blind"}
                    </button>
                    <button
                      disabled={!playable.length}
                      className="play"
                      onClick={() =>
                        play(playing ? [] : playable.map((r) => r.id))
                      }
                    >
                      {playing ? (
                        <Square size={13} fill="currentColor" />
                      ) : (
                        <Play size={14} fill="currentColor" />
                      )}
                      {playing ? "Stop all" : "Play all"}
                    </button>
                  </>
                )}
              </div>
              {tab === "Statistics" ? (
                <>
                  <p className="summary">
                    {filtered.length} runs　·　
                    {filtered.filter(canPlay).length} playable　·　
                    {fmt(
                      filtered.reduce((sum, r) => sum + (r.total || 0), 0),
                    )}{" "}
                    reported tokens
                    {filtered.some((r) => r.partialUsage)
                      ? " (includes partial counts)"
                      : ""}
                    　·　≈ $
                    {filtered
                      .reduce((sum, r) => sum + (r.cost || 0), 0)
                      .toFixed(3)}{" "}
                    estimated API cost
                    {filtered.some((r) => r.cost == null)
                      ? " (priced runs only)"
                      : ""}
                  </p>
                  {filtered.some((r) => r.sharedDraft) && (
                    <p>Totals include the shared draft once per variant.</p>
                  )}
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
                              rows.some((r) => r[key] == null)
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
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </details>
                  <div className="table">
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Model",
                            "Prompt",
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
                        {filtered
                          .slice((statsPage - 1) * 75, statsPage * 75)
                          .map((r) => (
                            <tr key={r.id}>
                              <td>
                                <button onClick={() => open(r)}>
                                  {r.model}
                                </button>
                              </td>
                              <td>
                                {label(r)}
                                {!canPlay(r)
                                  ? " · " + (r.missing ? "No file" : "Error")
                                  : r.interruption
                                    ? " · Partial"
                                    : ""}
                              </td>
                              <td>{r.started.slice(0, 10)}</td>
                              <td>{r.iteration}</td>
                              <td>{r.effort}</td>
                              <td>{duration(r)}</td>
                              {[
                                r.input,
                                r.cached,
                                r.output,
                                r.reasoning,
                                r.total,
                                r.cost,
                                r.test?.fps,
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
                      count={Math.ceil(filtered.length / 75)}
                      change={(n) => go({ page: String(n) })}
                    />
                  </div>
                </>
              ) : (
                <div
                  className="grid"
                  style={
                    {
                      "--n": +layout[0],
                      "--rows": +layout[2],
                    } as React.CSSProperties
                  }
                >
                  {shown.map(render)}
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
                          View prompt
                        </button>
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
      <footer>
        {runs.length} runs · {unique(runs.map((r) => r.model)).length} models ·
        ≈ estimated API cost · — unavailable ·{" "}
        {runs.some((r) => r.partialUsage) ? "* partial usage · " : ""}
        <a href={git + "#methodology"}>Methodology ↗</a>
      </footer>
      {modal && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (screen === "viewer") void toggle("viewer");
            else close();
          }}
        >
          <div className="row">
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
            <button onClick={close}>Close ×</button>
          </div>
          {modal === "find" ? (
            <Find
              prompts={prompts}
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
                for ← / →, F and X.
              </p>
            </div>
          ) : detail ? (
            <>
              {detail.partialUsage && (
                <p>
                  Token counts and cost use the last recorded usage before the
                  time limit.
                </p>
              )}
              {detail.interruption && (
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
                    viewer
                    task={task(detail)}
                    key={detail.id}
                    run={detail}
                  />
                  {screen === "viewer" && (
                    <div className="screen-bar">
                      <strong>
                        {blind ? "Blind comparison" : detail.model}
                      </strong>
                      <span>{label(detail)}</span>
                      {navigation}
                      <button
                        onClick={full}
                        title={modifier + "F · Leave fullscreen"}
                        aria-label="Leave fullscreen"
                      >
                        ⤡ <kbd>{modifier}F</kbd>
                      </button>
                      <button
                        onClick={close}
                        title={modifier + "X · Close result"}
                        aria-label="Close result"
                      >
                        Close × <kbd>{modifier}X</kbd>
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className="tools">
                {gameDetail && canPlay(detail) && (
                  <small>Click to play. Hold Shift for ← / →, F and X.</small>
                )}
                {canPlay(detail) && (
                  <button onClick={full}>
                    Fullscreen ⤢ <kbd>{modifier}F</kbd>
                  </button>
                )}
                <button onClick={share}>{notice || "Share ↗"}</button>
                {!blind && (
                  <a href={git + "/tree/main/public/runs/" + detail.id}>
                    {detail.missing ? "Record" : "Source"} ↗
                  </a>
                )}
              </div>
              {!blind && (
                <>
                  {detail.protocol === "draft-review-v1" && (
                    <p>
                      {detail.sharedDraft &&
                        "This review reused the standard draft. "}
                      Time and tokens cover the draft and the second request,
                      including a failed revision when the draft is displayed.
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
                  <dl>
                    {Object.entries({
                      Harness: detail.agent,
                      ...(detail.capture ? { Recorder: detail.capture } : {}),
                      ...(detail.usageReports
                        ? { "Usage reports": detail.usageReports }
                        : {}),
                      ...(detail.attempt ? { Attempt: detail.attempt } : {}),
                      "Time limit": detail.limitSeconds
                        ? detail.limitSeconds + " s"
                        : "Uncapped",
                      Company: detail.company,
                      Effort: detail.effort,
                      "UTC start": detail.started.slice(0, 19),
                      "Agent elapsed": detail.seconds + " s",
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
                      "FPS (sample)": fmt(detail.test?.fps),
                      "Minimum FPS": fmt(detail.test?.minFps),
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
            <PromptPanel p={prompt} matrix={progress} git={git} />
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

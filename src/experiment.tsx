import { RotateCcw, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

// Gallery only. A run may fail after its initial browser check. Never forward
// exception text, hide the original error or change the submitted script.
export const runtimeNotice = `
;(() => {
  const notify = () => {
    removeEventListener("error", notify);
    removeEventListener("unhandledrejection", notify);
    parent.postMessage("renderfolio:runtime-error", "*");
  };
  addEventListener("error", notify);
  addEventListener("unhandledrejection", notify);
})();`;

// Moving across attached DOM parents normally reloads an iframe. During the
// same React commit, preserve a running experiment if the browser supports a
// state-preserving move. A deliberate restart always creates a fresh document.
type Transfer = { node: HTMLIFrameElement; fromViewer: boolean };
const moving = new Map<string, Transfer>();
export function Experiment({
  id,
  viewer,
  game,
  fixed,
  restart,
  load,
}: {
  id: string;
  viewer: boolean;
  game: boolean;
  fixed: boolean;
  restart: () => void;
  load: () => Promise<string>;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [issue, showIssue] = useState(false);
  const fetchHTML = useRef(load);
  useLayoutEffect(() => {
    const host = slot.current!;
    const previous = moving.get(id);
    let node: HTMLIFrameElement | undefined;
    if (
      previous &&
      previous.fromViewer !== viewer &&
      previous.node.isConnected
    ) {
      try {
        host.moveBefore(previous.node, null);
        node = previous.node;
        moving.delete(id);
      } catch {
        /* Recreate the run if the browser cannot move it. */
      }
    }
    const el = node || document.createElement("iframe");
    el.name = viewer ? "viewer" : "card";
    el.title = "Interactive render";
    el.dataset.game = String(game);
    let active = true;
    const ready = () => {
      if (!active || !el.srcdoc) return;
      el.dataset.loaded = "true";
      setLoading(false);
      if (viewer && game) el.focus({ preventScroll: true });
    };
    const failed = (event: MessageEvent) => {
      if (
        !active ||
        event.data !== "renderfolio:runtime-error" ||
        event.origin !== "null" ||
        !event.source ||
        event.source !== el.contentWindow
      )
        return;
      el.dataset.issue = "true";
      showIssue(true);
    };
    window.addEventListener("message", failed);
    showIssue(el.dataset.issue === "true");
    if (node) ready();
    else {
      el.setAttribute("sandbox", "allow-scripts");
      el.referrerPolicy = "no-referrer";
      host.append(el);
      fetchHTML
        .current()
        .then((html) => {
          if (!active) return;
          el.addEventListener("load", ready, { once: true });
          el.srcdoc = html;
        })
        .catch(() => {
          if (!active) return;
          el.srcdoc =
            "<body style='background:#15161a;color:white;font:14px system-ui'>Unable to load render. Use Restart to try again.</body>";
          setLoading(false);
        });
    }
    return () => {
      active = false;
      window.removeEventListener("message", failed);
      el.removeEventListener("load", ready);
      if (!el.dataset.loaded || !el.isConnected || !document.body.moveBefore)
        return;
      // A temporary parent lives only until the current synchronous commit ends.
      const mount = document.createElement("div");
      mount.hidden = true;
      document.body.append(mount);
      try {
        mount.moveBefore(el, null);
        moving.set(id, { node: el, fromViewer: viewer });
      } catch {
        mount.remove();
        return;
      }
      queueMicrotask(() => {
        if (moving.get(id)?.node === el) moving.delete(id);
        mount.remove();
      });
    };
  }, [id, viewer, game]);
  useLayoutEffect(() => {
    const host = slot.current!;
    const el = host.querySelector("iframe")!;
    el.classList.toggle("fixed-view", fixed);
    if (!fixed) return;
    const fit = () => {
      const scale = Math.min(host.clientWidth / 960, host.clientHeight / 540);
      el.style.setProperty("--fit", String(scale));
    };
    const observer = new ResizeObserver(fit);
    fit();
    observer.observe(host);
    return () => observer.disconnect();
  }, [fixed, id]);
  return (
    <>
      {loading && (
        <div className="live-loading" role="status">
          <span />
          Loading experiment
        </div>
      )}
      <div className="experiment" ref={slot} />
      {issue && (
        <div className="run-alert" role="status">
          <span>Experiment error</span>
          <button onClick={restart} aria-label="Restart this render">
            <RotateCcw size={14} aria-hidden="true" />
            Restart
          </button>
          <button
            aria-label="Dismiss experiment error"
            onClick={() => {
              const el = slot.current?.querySelector("iframe");
              if (el) delete el.dataset.issue;
              showIssue(false);
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

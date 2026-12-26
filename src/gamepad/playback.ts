import { directions, type Profile } from "./profiles";
import type { Sample } from "./device";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
type Event = {
  code: string;
  down?: boolean;
  repeat?: boolean;
  x?: number;
  y?: number;
};

// A session is bound to one exact iframe. Never post to every card or give a
// submission a reference to the controller, the gallery or other experiments.
export class Playback {
  private held = new Map<string, number>();
  private arrows: boolean[] = [];
  private cursor = { x: 0.5, y: 0.5 };
  private hideAt = 0;
  private last = 0;
  private host: HTMLElement;
  private win: Window;
  frame: HTMLIFrameElement;
  constructor(frame: HTMLIFrameElement) {
    this.frame = frame;
    this.host = frame.parentElement!;
    this.win = frame.contentWindow!;
    this.host.classList.add("controlled");
  }
  private post(event: Event) {
    this.win.postMessage({ renderfolioController: event }, "*");
  }
  stop() {
    if (this.held.size) this.post({ code: "Release" });
    this.held.clear();
    this.host.classList.remove("controlled", "aiming", "dragging");
    this.host.style.removeProperty("--cursor-x");
    this.host.style.removeProperty("--cursor-y");
  }
  private point(
    x: number,
    y: number,
    click: boolean,
    time: number,
    dt: number,
    slow: boolean,
  ) {
    if (!x && !y && !click) {
      this.host.classList.remove("dragging");
      if (time > this.hideAt) this.host.classList.remove("aiming");
      return;
    }
    const rect = this.frame.getBoundingClientRect(),
      box = this.host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const speed = (slow ? 0.23 : 0.88) * dt * Math.min(1, Math.hypot(x, y));
    this.cursor.x = clamp(this.cursor.x + x * speed);
    this.cursor.y = clamp(
      this.cursor.y + (y * speed * rect.width) / rect.height,
    );
    this.hideAt = time + 2300;
    this.host.classList.add("aiming");
    this.host.classList.toggle("dragging", click);
    this.host.style.setProperty(
      "--cursor-x",
      rect.left - box.left + rect.width * this.cursor.x + "px",
    );
    this.host.style.setProperty(
      "--cursor-y",
      rect.top - box.top + rect.height * this.cursor.y + "px",
    );
    if (x || y || !this.held.has("Click"))
      this.post({ code: "Move", ...this.cursor });
  }
  play({ buttons: b, axes: a }: Sample, config: Profile, time: number) {
    const dt = this.last ? Math.min(0.05, (time - this.last) / 1000) : 1 / 60;
    this.last = time;
    const next = new Set<string>();
    const digital = [-a[1], a[1], -a[0], a[0], -a[3], a[3]];
    this.arrows = digital.map((v, i) => v > (this.arrows[i] ? 0.19 : 0.39));
    const twin = config.motion === "wheels";
    const pointer =
      b[4] || config.motion === "cursor" || config.motion === "none";
    if (!pointer) {
      directions[config.motion].forEach((code, i) => {
        if (code && (b[12 + i] || this.arrows[i])) next.add(code);
      });
      if (twin) {
        if (this.arrows[4]) next.add("ArrowUp");
        if (this.arrows[5]) next.add("ArrowDown");
      }
    }

    const px = pointer ? Number(b[15]) - Number(b[14]) || a[0] : 0;
    const py = pointer ? Number(b[13]) - Number(b[12]) || a[1] : 0;
    const dx = (twin ? 0 : a[2]) || px;
    const dy = (twin ? 0 : a[3]) || py;
    config.buttons.forEach(([code], i) => {
      if (code && b[i] && !(b[4] && i === 0)) next.add(code);
    });
    if (b[5] || b[7] || (b[4] && b[0])) next.add("Click");

    this.point(dx, dy, next.has("Click"), time, dt, b[6]);
    for (const code of this.held.keys()) {
      if (!next.has(code)) {
        this.post({ code, down: false });
        this.held.delete(code);
      }
    }
    for (const code of next) {
      const due = this.held.get(code);
      if (due === undefined) {
        this.post({ code, down: true });
        this.held.set(code, time + 320);
      } else if (
        time >= due &&
        ((config.repeat && /^(Arrow|Key[WS])/.test(code)) ||
          code.startsWith("Wheel"))
      ) {
        this.post({ code, down: true, repeat: true });
        this.held.set(code, time + 68);
      }
    }
  }
}

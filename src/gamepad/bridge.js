// Only the online game viewer adds this input adapter to its sandbox runtime.
// It accepts events from the parent, never a controller ID, script or selector.
(() => {
  const namedButtons = new Set([
    "left",
    "right",
    "act",
    "run",
    "launch",
    "undo",
    "redo",
    "reset",
    "go",
    "ping",
    "visual",
    "access",
    "ok",
    "bStart",
    "bNext",
    "bPrev",
    "hit",
    "slow",
    "choice1",
    "choice2",
    "choice3",
    "choice4",
    "test",
    "play",
    "commit",
    "end",
    "clear",
  ]);
  const names = { Space: " ", ShiftLeft: "Shift" };
  const held = new Map();
  const pointers = new Map();
  let cursor = { x: 0.5, y: 0.5 };

  function keyboard(code, down, repeat = false) {
    if (
      !/^(Arrow(Up|Down|Left|Right)|Key[A-Z]|Digit[0-9]|Space|Enter|ShiftLeft|Tab|Escape)$/.test(
        code,
      )
    )
      return;
    if (repeat ? !held.has(code) || !down : held.has(code) === down) return;
    const focused = document.activeElement;
    const target =
      held.get(code) ||
      (focused?.matches("canvas,[tabindex]:not(button,input,select,textarea)")
        ? focused
        : document.body);
    if (down) held.set(code, target);
    else held.delete(code);
    const key = names[code] || code.replace(/^(Key|Digit)/, "");
    (target?.isConnected ? target : document.body)?.dispatchEvent(
      new KeyboardEvent(down ? "keydown" : "keyup", {
        code,
        key: code.startsWith("Key") ? key.toLowerCase() : key,
        repeat,
        shiftKey: held.has("ShiftLeft"),
        bubbles: true,
        cancelable: true,
      }),
    );
  }

  function position(button) {
    if (button) {
      const r = button.getBoundingClientRect();
      return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    }
    return {
      clientX: Math.min(innerWidth - 1, cursor.x * innerWidth),
      clientY: Math.min(innerHeight - 1, cursor.y * innerHeight),
    };
  }
  const hit = (pos) => document.elementFromPoint(pos.clientX, pos.clientY);
  const at = (pos, target) => {
    if (
      !(target instanceof HTMLInputElement) ||
      target.type !== "range" ||
      target.disabled
    )
      return;
    const r = target.getBoundingClientRect();
    const min = Number(target.min || 0),
      max = Number(target.max || 100);
    const old = target.value;
    target.value = String(
      min +
        (max - min) *
          Math.min(1, Math.max(0, (pos.clientX - r.left) / r.width)),
    );
    if (old !== target.value)
      target.dispatchEvent(new Event("input", { bubbles: true }));
  };

  // Browser capture rejects synthetic IDs. Only during this virtual event,
  // handle capture locally on its target and ancestors. Real input goes to
  // the browser, and the frame's prototypes are never changed.
  function pointer(target, type, pos, state) {
    if (!target) return;
    const down = type === "down" || (type === "move" && state.active);
    const init = {
      ...pos,
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      pointerId: state.id,
      pointerType: "mouse",
      isPrimary: true,
      button: type === "move" ? -1 : 0,
      buttons: down ? 1 : 0,
      pressure: down ? 0.5 : 0,
    };
    const restore = [];
    try {
      for (let el = target; el; el = el.parentElement) {
        for (const method of [
          "setPointerCapture",
          "hasPointerCapture",
          "releasePointerCapture",
        ]) {
          const original = el[method];
          if (
            !original ||
            Object.hasOwn(el, method) ||
            !Object.isExtensible(el)
          )
            continue;
          Object.defineProperty(el, method, {
            configurable: true,
            value(id) {
              if (id !== state.id) return original.call(this, id);
              if (method === "hasPointerCapture") return state.capture === this;
              if (method === "setPointerCapture") state.capture = this;
              else if (state.capture === this) state.capture = null;
            },
          });
          restore.push([el, method]);
        }
      }
      const proceed = target.dispatchEvent(
        new PointerEvent("pointer" + type, init),
      );
      if (type === "down") state.mouse = proceed;
      if (type !== "cancel" && state.mouse !== false) {
        target.dispatchEvent(
          new MouseEvent("mouse" + type, { ...init, button: 0 }),
        );
      }
    } finally {
      for (const [el, method] of restore) delete el[method];
    }
    if (down) at(pos, target);
    if (type === "up" || type === "cancel") {
      state.capture?.dispatchEvent(
        new PointerEvent("lostpointercapture", init),
      );
      if (
        type === "up" &&
        target instanceof HTMLInputElement &&
        target.type === "range"
      )
        target.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  const free = { id: 8000 };
  function move(x, y) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1
    )
      return;
    cursor = { x, y };
    const state = pointers.get("Click");
    const pos = position();
    if (
      state &&
      Math.hypot(
        pos.clientX - state.origin.clientX,
        pos.clientY - state.origin.clientY,
      ) > 5
    )
      state.drag = true;
    pointer(
      state?.capture || state?.target || hit(pos),
      "move",
      pos,
      state || free,
    );
  }
  function press(code, down, cancel = false) {
    let state = pointers.get(code);
    if (Boolean(state) === down) return;
    if (down) {
      const name = code.slice(1);
      const choice = /^choice([1-4])$/.exec(name);
      // Resolve four fixed choice positions only. The parent cannot send
      // an arbitrary selector, and the model's original DOM remains unchanged.
      const button =
        code === "Click"
          ? null
          : choice
            ? document.querySelector(
                `.actions > button:nth-of-type(${choice[1]})`,
              )
            : document.getElementById(name);
      if (
        code !== "Click" &&
        (!(button instanceof HTMLButtonElement) ||
          button.disabled ||
          (button.checkVisibility &&
            !button.checkVisibility({
              visibilityProperty: true,
              opacityProperty: true,
            })) ||
          !button.getClientRects().length)
      )
        return;
      const pos = position(button);
      const target = button || hit(pos);
      // Some game footers extend below the viewport. A mapped button can
      // be activated there like a keyboard shortcut, without scrolling the game.
      if (!target || (button && hit(pos) && !button.contains(hit(pos)))) return;
      state = {
        target,
        button,
        origin: pos,
        active: true,
        id:
          code === "Click"
            ? 8000
            : 8001 + [...namedButtons].indexOf(code.slice(1)),
      };
      pointers.set(code, state);
      pointer(target, "down", pos, state);
    } else {
      pointers.delete(code);
      const pos = position(state.button);
      const target = state.target;
      pointer(state.capture || target, cancel ? "cancel" : "up", pos, state);
      if (
        !cancel &&
        !state.drag &&
        target.isConnected &&
        (target.contains(hit(pos)) || (state.button && !hit(pos)))
      )
        target.dispatchEvent(
          new MouseEvent("click", {
            ...pos,
            bubbles: true,
            cancelable: true,
            view: window,
            detail: 1,
          }),
        );
    }
  }

  addEventListener("message", (e) => {
    if (e.source !== parent) return;
    const data = e.data?.renderfolioController;
    if (!data) return;
    const { code, down, repeat, x, y } = data;
    if (code === "Release") {
      for (const key of [...held.keys()]) keyboard(key, false);
      for (const key of [...pointers.keys()]) press(key, false, true);
    } else if (code === "Move") move(x, y);
    else if (typeof code === "string" && typeof down === "boolean") {
      if (
        code === "Click" ||
        (code.startsWith("#") && namedButtons.has(code.slice(1)))
      )
        press(code, down);
      else if (code === "WheelUp" || code === "WheelDown") {
        const pos = position();
        if (down)
          hit(pos)?.dispatchEvent(
            new WheelEvent("wheel", {
              ...pos,
              bubbles: true,
              cancelable: true,
              deltaY: code === "WheelDown" ? 90 : -90,
            }),
          );
      } else keyboard(code, down, repeat === true);
    }
  });
})();

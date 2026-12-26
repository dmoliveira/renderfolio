import { useEffectEvent, useLayoutEffect, useState } from "react";
import {
  calibrated,
  devices,
  empty,
  getCalibration,
  moving,
  rawInputs,
  sameSample,
  type Device,
  type Sample,
  type Calibration,
} from "./device";
import { Playback } from "./playback";
import type { Profile } from "./profiles";

type Action =
  | "previous"
  | "next"
  | "restart"
  | "close"
  | "guide"
  | "launch"
  | "full"
  | "previousGame"
  | "nextGame";
type Input = {
  enabled: boolean;
  open: boolean;
  device: number;
  zone: number;
  calibration?: { key: string; map: Calibration };
  learning: boolean;
  learn: (source: string) => void;
  frame: () => HTMLIFrameElement | null;
  idle: boolean;
  action: (a: Action) => void;
  profile: Profile;
};
export const calibrationKey = (d: Device) => "device." + d.mapping + "." + d.id;
export function usePad(input: Input) {
  const current = useEffectEvent(() => input);
  const [list, show] = useState<Device[] | null>([]);
  const [sample, display] = useState(empty);
  const watching = input.enabled;
  useLayoutEffect(() => {
    if (!watching) return;
    let last = empty(),
      painted = empty();
    let player: Playback | undefined;
    let active = "",
      signature = "",
      mapped: Calibration = {},
      waiting = true;
    let wasOpen = false;
    let previous: Set<string> | undefined;
    let rest = new Set<string>();
    let disposed = false;
    let animation = 0,
      timer = 0;
    const stop = () => {
      player?.stop();
      player = undefined;
      waiting = true;
      previous = undefined;
    };
    function update(time: number) {
      const cfg = current();
      // A held test button should never activate when dismissing the guide.
      if (wasOpen && !cfg.open) waiting = true;
      wasOpen = cfg.open;
      const pads = devices();
      const next = pads
        ? JSON.stringify(pads.map((g) => [g.id, g.index, g.mapping]))
        : "blocked";
      if (signature !== next) {
        signature = next;
        show(
          pads?.map(({ id, index, mapping, layout }) => ({
            id,
            index,
            mapping,
            layout,
          })) ?? null,
        );
      }
      const pad = pads?.find((p) => p.index === cfg.device) ?? pads?.[0];
      if (!pad) {
        if (active) {
          stop();
          active = "";
          painted = empty();
          display(painted);
        }
        return false;
      }
      const id = pad.index + "." + calibrationKey(pad);
      if (active !== id) {
        stop();
        active = id;
        last = empty();
        mapped = getCalibration(calibrationKey(pad));
      }
      const now = calibrated(
        pad,
        cfg.calibration?.key === calibrationKey(pad)
          ? cfg.calibration.map
          : mapped,
        last,
        cfg.zone,
      );
      const b = now.buttons;
      const pressed = (i: number) => b[i] && !last.buttons[i];
      if (cfg.open && !sameSample(painted, now)) display((painted = now));
      if (!document.hasFocus() || document.hidden) {
        stop();
      } else if (cfg.open && cfg.learning) {
        const raw = rawInputs(pad);
        if (!previous) rest = raw;
        const edge =
          previous &&
          [...raw].find((key) => !previous?.has(key) && !rest.has(key));
        if (edge) cfg.learn(edge);
        previous = raw;
        waiting = true;
      } else {
        previous = undefined;
        const frame = cfg.open ? null : cfg.frame();
        if (player && player.frame !== frame) stop();
        if (waiting) {
          if (!moving(now)) waiting = false;
        } else if (b[8] || b[9] || cfg.open) {
          if (player) {
            player.stop();
            player = undefined;
          }
          if (pressed(9)) {
            cfg.action(b[8] && !cfg.open ? "close" : "guide");
            waiting = true;
          } else if (!cfg.open && b[8]) {
            if (cfg.idle && pressed(0)) cfg.action("launch");
            else if (pressed(14)) cfg.action("previous");
            else if (pressed(15)) cfg.action("next");
            else if (pressed(12)) cfg.action("restart");
            else if (pressed(13)) cfg.action("full");
            else if (cfg.idle && pressed(4)) cfg.action("previousGame");
            else if (cfg.idle && pressed(5)) cfg.action("nextGame");
          }
        } else if (last.buttons[8] || last.buttons[9]) {
          // Do not turn a gallery chord into a move in the next game.
          waiting = moving(now);
        } else if (
          !cfg.idle &&
          frame?.dataset.loaded &&
          frame.contentWindow &&
          !cfg.profile.incomplete
        ) {
          player ??= new Playback(frame);
          player.play(now, cfg.profile, time);
        }
      }
      last = now;
      return true;
    }
    function tick(time: number) {
      // Entering fullscreen can synchronously unmount this hook from inside
      // update(). Do not schedule a second reader for the grid we just left.
      if (disposed) return;
      const connected = update(time);
      if (disposed) return;
      if (connected) animation = requestAnimationFrame(tick);
      else timer = window.setTimeout(wake, 350);
    }
    function wake() {
      clearTimeout(timer);
      cancelAnimationFrame(animation);
      animation = requestAnimationFrame(tick);
    }
    const disconnect = (e: GamepadEvent) => {
      if (active === e.gamepad.index + "." + calibrationKey(e.gamepad)) stop();
      wake();
    };
    const blur = () => {
      if (!document.hasFocus() || document.hidden) stop();
    };
    window.addEventListener("gamepadconnected", wake);
    window.addEventListener("gamepaddisconnected", disconnect);
    window.addEventListener("blur", blur);
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", blur);
    wake();
    return () => {
      disposed = true;
      stop();
      clearTimeout(timer);
      cancelAnimationFrame(animation);
      window.removeEventListener("gamepadconnected", wake);
      window.removeEventListener("gamepaddisconnected", disconnect);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", blur);
    };
  }, [watching]);
  return { devices: list, sample };
}

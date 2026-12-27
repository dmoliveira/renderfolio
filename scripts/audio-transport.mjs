// Measure Web Audio output inside the already muted capture browser. The
// analyser observes the submitted graph without changing the saved source.
export function installAudioMeter() {
  const taps = new Map();
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    const result = connect.call(this, target, ...args);
    if (
      target === this.context.destination &&
      this.context instanceof AudioContext
    ) {
      let tap = taps.get(this.context);
      if (!tap) {
        tap = this.context.createAnalyser();
        tap.fftSize = 2048;
        taps.set(this.context, tap);
      }
      connect.call(this, tap, args[0] ?? 0);
    }
    return result;
  };
  let peak = 0;
  const buffer = new Float32Array(2048);
  setInterval(() => {
    for (const [context, tap] of taps) {
      if (context.state !== "running") continue;
      tap.getFloatTimeDomainData(buffer);
      for (const value of buffer) peak = Math.max(peak, Math.abs(value));
    }
  }, 12);
  window.__rfAudioPeak = () => {
    const value = peak;
    peak = 0;
    return value;
  };
}

async function firstVisible(locator) {
  for (let i = 0; i < (await locator.count()); i++) {
    const candidate = locator.nth(i);
    if ((await candidate.isVisible()) && (await candidate.isEnabled()))
      return candidate;
  }
  return null;
}

// Check only when a recognizable transport control is present. A missing
// recognizable control is reported as untested for manual review.
export async function checkAudioTransport(view, page, id) {
  const read = () => view.evaluate(() => window.__rfAudioPeak());
  const errors = [];
  const start = await firstVisible(
    view.getByRole("button", {
      name: /start\s+(?:audio|sound|listening)|play\s+(?:example|demo|tone|sound|audio|music)|enable\s+(?:audio|sound)|^\s*listen\s*$/i,
    }),
  );
  if (!start) return { checked: false, errors };
  const before = await read();
  if (before > 0.001) errors.push("Audio played before user action");
  await start.click({ timeout: 5000 });
  await page.waitForTimeout(2500);
  let playing = await read();
  if (id === "083" && playing <= 0.001) {
    const note = await firstVisible(
      view.getByRole("button", { name: /play\s+[a-g][0-9]/i }),
    );
    if (note) {
      await note.focus();
      await page.keyboard.down("Space");
      await page.waitForTimeout(1000);
      await page.keyboard.up("Space");
      playing = Math.max(playing, await read());
    }
  }
  if (playing <= 0.001) errors.push("No audio output after starting");
  const stop = await firstVisible(
    view.getByRole("button", { name: /\bstop\b/i }),
  );
  let stopped = null;
  if (stop) {
    await stop.click({ timeout: 5000 });
    await page.waitForTimeout(800);
    await read();
    await page.waitForTimeout(700);
    stopped = await read();
    if (stopped > 0.001) errors.push("Audio continued after stopping");
  }
  return { checked: true, stopChecked: !!stop, errors };
}

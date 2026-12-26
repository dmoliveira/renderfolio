// Test the transport on the first two audio prompts without recording the
// computer or changing a submission. The analyser taps the live output graph.
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import { frame } from "../src/frame.js";
import { sourceText } from "../src/source.js";

function meter() {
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
  const block = new Float32Array(2048);
  setInterval(() => {
    for (const [context, tap] of taps) {
      if (context.state !== "running") continue;
      tap.getFloatTimeDomainData(block);
      for (const sample of block) peak = Math.max(peak, Math.abs(sample));
    }
  }, 12);
  window.rfReadPeak = () => {
    const result = peak;
    peak = 0;
    return result;
  };
}

const vendor = fs.readFileSync("public/three.js", "utf8");
const browser = await chromium.launch({ args: ["--mute-audio"] });
const failures = [];
try {
  for (const id of ["844", "845"]) {
    for (const model of ["luna", "terra", "sol", "astra"]) {
      const key = id + "/" + model + "/01";
      const page = await browser.newPage({
        viewport: { width: 960, height: 540 },
      });
      try {
        const html = sourceText(
          JSON.parse(
            fs.readFileSync("public/runs/" + key + "/source.json", "utf8"),
          ),
        );
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.route("**/*", (route) => route.abort());
        await page.addInitScript(meter);
        await page.setContent(
          '<style>body{margin:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
        );
        await page.locator("iframe").evaluate(
          (el, src) => {
            el.srcdoc = src;
          },
          frame(html, vendor),
        );
        const view = page.frames()[1];
        const play = view.locator("#play");
        await play.waitFor({ timeout: 5000 });
        const read = () => view.evaluate(() => window.rfReadPeak());
        await page.waitForTimeout(350);
        const before = await read();
        await play.click({ timeout: 5000 });
        await view.waitForFunction(() => window.rfReadPeak() > 0.001, null, {
          timeout: 4000,
        });
        await page.waitForTimeout(330);
        const playing = await read();
        await view.locator("#stop").click({ timeout: 3500 });
        await page.waitForTimeout(700);
        await read();
        await page.waitForTimeout(720);
        const after = await read();
        console.log(
          key,
          "peaks before / playing / stopped",
          [before, playing, after].map((x) => x.toFixed(6)).join(" / "),
        );
        assert.deepEqual(errors, []);
        assert(before < 0.0001, "Audio before a gesture");
        assert(playing > 0.001, "No sustained audio after Play");
        assert(after < 0.0001, "Signal continues after Stop");
      } catch (error) {
        failures.push(key + " " + error.message);
      } finally {
        await page.close();
      }
    }
  }
  assert.deepEqual(failures, []);
  console.log("Play and stop checks passed on all eight submissions.");
} finally {
  await browser.close();
}

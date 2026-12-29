// Test eight fresh documents per submission, with unchanged source and muted audio.
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "./replay-inputs.mjs";

const runs = replayInputs(process.argv.slice(2));
const browser = await chromium.launch({ args: ["--mute-audio"] });
try {
  for (const [id, { source, task, input, run }] of runs) {
    const html = frame(
      source,
      engine,
      Boolean(task.controls || task.game),
      input,
      task.asset?.split("/").pop(),
    );
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    page.setDefaultTimeout(30000);
    const trials = [];
    try {
      await page.route("**/*", (r) => r.abort());
      await page.setContent(
        '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      const el = page.locator("iframe");
      for (let i = 0; i < 8; i++) {
        const errors = [];
        const report = (e) => {
          if (errors.length < 3) errors.push(e.message.slice(0, 160));
        };
        page.on("pageerror", report);
        try {
          await el.evaluate((e, text) => {
            delete e.dataset.ready;
            e.onload = () => {
              e.dataset.ready = "1";
            };
            e.srcdoc = text;
          }, html);
          await page.locator('iframe[data-ready="1"]').waitFor();
          await page.waitForTimeout(700);
          trials.push(errors);
        } finally {
          page.off("pageerror", report);
        }
      }
    } finally {
      await page.close();
    }
    const failures = trials.filter((t) => t.length).length;
    console.log(
      JSON.stringify({
        id,
        sha256: run.sha256,
        browser: browser.version(),
        starts: trials.length,
        failures,
        trials,
      }),
    );
    if (failures) process.exitCode = 1;
  }
} finally {
  await browser.close();
}

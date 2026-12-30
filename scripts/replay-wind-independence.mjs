import { chromium } from "playwright";
import { PNG } from "pngjs";
import { windDiff } from "./wind-diff.mjs";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "../scripts/replay-inputs.mjs";
import { browserArgs } from "../scripts/browser-args.mjs";
import fs from "node:fs";
const output = process.env.RENDERFOLIO_EVIDENCE_DIR || ".private";
fs.mkdirSync(output, { recursive: true });
const specs = {
  terra: { canvas: "#after", idle: "#idle", wind: "#wind", kind: "checkbox" },
  sol: { canvas: "#stage", idle: "#speed", wind: "#wind", kind: "range" },
  astra: { canvas: "#scene", idle: "#idle", wind: "#wind", kind: "range" },
};
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const { run, source, input } of replayInputs(["347"]).values()) {
    const model = run.id.split("/")[1],
      spec = specs[model];
    if (process.argv[2] && model !== process.argv[2]) continue;
    if (!spec) {
      console.log(model, "no zero-idle test configured");
      continue;
    }
    const page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        serviceWorkers: "block",
      }),
      errors = [],
      result = {
        id: "347",
        model,
        sha256: run.sha256,
        errors,
        testedAt: new Date().toISOString(),
      };
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
    try {
      await page.route("**/*", (r) => r.abort());
      await page.setContent(
        '<iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      await page.locator("iframe").evaluate(
        (el, doc) => {
          el.srcdoc = doc;
        },
        frame(source, engine, false, input, "forest.png"),
      );
      const v = page.frames()[1];
      await v.locator(spec.canvas).waitFor({ timeout: 60000 });
      await page.waitForTimeout(1800);
      if (spec.kind === "checkbox") await v.locator(spec.idle).uncheck();
      else
        await v.locator(spec.idle).evaluate((el) => {
          el.value = "0";
          el.dispatchEvent(new Event("input", { bubbles: true }));
        });
      const get = async () => {
        const data = await v
          .locator(spec.canvas)
          .evaluate((c) => c.toDataURL("image/png"));
        return PNG.sync.read(Buffer.from(data.split(",")[1], "base64"));
      };
      for (const [label, value] of [
        ["calm", 0],
        ["wind", 100],
      ]) {
        await v.locator(spec.wind).evaluate((el, n) => {
          el.value = String(n);
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }, value);
        await page.waitForTimeout(400);
        const a = await get();
        await page.screenshot({
          path: `${output}/347-${model}-independent-${label}-first.jpg`,
          type: "jpeg",
          quality: 84,
        });
        await page.waitForTimeout(1100);
        const b = await get();
        await page.screenshot({
          path: `${output}/347-${model}-independent-${label}-later.jpg`,
          type: "jpeg",
          quality: 84,
        });
        result[label] = windDiff(a, b);
      }
    } catch (e) {
      result.exception = e.message.split("\n")[0].slice(0, 240);
    } finally {
      fs.writeFileSync(
        `${output}/347-${model}-independent.json`,
        JSON.stringify(result, null, 2) + "\n",
      );
      console.log(model, JSON.stringify(result));
      await page.close();
    }
  }
} finally {
  await browser.close();
}

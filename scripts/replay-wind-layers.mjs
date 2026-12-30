import { chromium } from "playwright";
import { PNG } from "pngjs";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "../scripts/replay-inputs.mjs";
import { browserArgs } from "../scripts/browser-args.mjs";
import { windDiff } from "../scripts/wind-diff.mjs";
import fs from "node:fs";
const output = process.env.RENDERFOLIO_EVIDENCE_DIR || ".private";
fs.mkdirSync(output, { recursive: true });
const spec = {
  terra: { canvas: "#after", idle: "#idle", kind: "checkbox" },
  sol: { canvas: "#stage", idle: "#speed", kind: "range" },
  astra: { canvas: "#scene", idle: "#idle", kind: "range" },
};
const model = process.argv[2];
if (!spec[model]) throw Error("Specify terra, sol or astra");
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const { run, source, input } of replayInputs([
    "347/" + model + "/01",
  ]).values()) {
    const page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        serviceWorkers: "block",
      }),
      errors = [],
      out = {
        id: "347",
        model,
        sha256: run.sha256,
        errors,
        testedAt: new Date().toISOString(),
        samples: {},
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
      const v = page.frames()[1],
        q = spec[model];
      await v.locator(q.canvas).waitFor({ timeout: 60000 });
      await page.waitForTimeout(1800);
      if (q.kind === "checkbox") await v.locator(q.idle).uncheck();
      else
        await v.locator(q.idle).evaluate((el) => {
          el.value = "0";
          el.dispatchEvent(new Event("input", { bubbles: true }));
        });
      await v.locator("#wind").evaluate((el) => {
        el.value = "100";
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
      const get = async () => {
        const data = await v
          .locator(q.canvas)
          .evaluate((c) => c.toDataURL("image/png"));
        return PNG.sync.read(Buffer.from(data.split(",")[1], "base64"));
      };
      const layers = ["tuft", "scarf", "tail"];
      for (const target of ["none", ...layers]) {
        for (const l of layers) {
          const enabled = l === target;
          if (model === "terra") {
            const box = v.locator(`[data-layer="${l}"]`);
            if (enabled) await box.check();
            else await box.uncheck();
          } else if (model === "sol") {
            const btn = v
              .locator("#layers .row")
              .filter({ hasText: new RegExp("^" + l + "$") });
            const opacity = await btn.evaluate((el) => el.style.opacity);
            if ((opacity !== "0.45") !== enabled) await btn.click();
          } else {
            const name = { tuft: "Hair tuft", scarf: "Scarf", tail: "Tail" }[l];
            const btn = v
              .locator("#layers .layer")
              .filter({ hasText: name })
              .locator("button");
            const pressed = await btn.getAttribute("aria-pressed");
            if ((pressed === "true") !== enabled) await btn.click();
          }
        }
        await page.waitForTimeout(250);
        const a = await get();
        await page.screenshot({
          path: `${output}/347-${model}-layer-${target}-first.jpg`,
          type: "jpeg",
          quality: 84,
        });
        await page.waitForTimeout(1100);
        const b = await get();
        await page.screenshot({
          path: `${output}/347-${model}-layer-${target}-later.jpg`,
          type: "jpeg",
          quality: 84,
        });
        out.samples[target] = windDiff(a, b);
      }
    } catch (e) {
      out.exception = e.message.split("\n")[0].slice(0, 240);
    } finally {
      fs.writeFileSync(
        `${output}/347-${model}-layers.json`,
        JSON.stringify(out, null, 2) + "\n",
      );
      console.log(JSON.stringify(out));
      await page.close();
    }
  }
} finally {
  await browser.close();
}

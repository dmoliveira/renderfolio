import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "../scripts/replay-inputs.mjs";
import { browserArgs } from "../scripts/browser-args.mjs";
import fs from "node:fs";
const output = process.env.RENDERFOLIO_EVIDENCE_DIR || ".private";
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const { run, source, task, input } of replayInputs([
    "346",
    "347",
  ]).values()) {
    const id = task.id,
      model = run.id.split("/")[1],
      page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        serviceWorkers: "block",
      }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
    const out = {
      id,
      model,
      sha256: run.sha256,
      errors,
      checks: [],
      captures: [],
      testedAt: new Date().toISOString(),
    };
    try {
      await page.route("**/*", (r) => r.abort());
      await page.setContent(
        '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      await page.locator("iframe").evaluate(
        (el, doc) => {
          el.srcdoc = doc;
        },
        frame(source, engine, false, input, "forest.png"),
      );
      const view = page.frames()[1];
      await view.locator("canvas").first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(1800);
      const snap = async (label) => {
        await page.screenshot({
          path: `${output}/${id}-${model}-review-${label}.jpg`,
          type: "jpeg",
          quality: 84,
        });
        out.captures.push(label);
      };
      if (id === "346") {
        await view.locator(model === "terra" ? "#pause" : "#play").click();
        await page.waitForTimeout(100);
        for (const item of ["Lantern", "Staff", "Spade"]) {
          const button = view
            .getByRole("button", { name: new RegExp(item, "i") })
            .first();
          if (!(await button.count())) {
            out[item] = "missing";
            continue;
          }
          await button.click();
          await page.waitForTimeout(200);
          await snap(item.toLowerCase());
          out[item] = "selected";
        }
        out.checks.push({
          name: "Choose three tools at the same paused pose",
          status: ["Lantern", "Staff", "Spade"].every(
            (k) => out[k] === "selected",
          )
            ? "passed"
            : "inconclusive",
        });
        out.checks.push({
          name: "Keep each tool aligned with the grip through a run",
          status: "inconclusive",
        });
      } else {
        await view.locator("#play").click();
        await page.waitForTimeout(120);
        const control = view.locator(model === "luna" ? "#strength" : "#wind");
        for (const [label, value] of [
          ["calm", 0],
          ["wind", 100],
        ]) {
          await control.evaluate((el, v) => {
            el.value = String(v);
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }, value);
          await page.waitForTimeout(200);
          await snap(label + "-first");
          await page.waitForTimeout(900);
          await snap(label + "-later");
        }
        out.checks.push({
          name: "Change wind while base animation is paused",
          status: "inconclusive",
        });
      }
    } catch (e) {
      out.exception = e.message.split("\n")[0].slice(0, 240);
    } finally {
      fs.writeFileSync(
        `${output}/${id}-${model}-review.json`,
        JSON.stringify(out, null, 2) + "\n",
      );
      console.log(id, model, JSON.stringify(out.checks), out.exception || "");
      await page.close();
    }
  }
} finally {
  await browser.close();
}

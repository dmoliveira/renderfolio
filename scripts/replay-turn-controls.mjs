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
    "344",
    "345",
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
      await view.locator("#play").click();
      await page.waitForTimeout(120);
      await snap("paused");
      if (id === "344") {
        const text = await view.locator("body").innerText();
        const inverse =
          /\b2\s*[·→,\-]?\s*5\s*[·→,\-]?\s*4\s*[·→,\-]?\s*1\s*[·→,\-]?\s*6\s*[·→,\-]?\s*3\b/;
        out.checks.push({
          name: "Display inverse shuffled positions 2, 5, 4, 1, 6, 3",
          status: inverse.test(text) ? "passed" : "inconclusive",
        });
        const next = view.locator("#next");
        if (await next.count()) {
          for (let k = 1; k <= 6; k++) {
            await next.click();
            await page.waitForTimeout(100);
            await snap("frame" + k);
          }
          out.checks.push({
            name: "Advance through six requested walk frames",
            status: "inconclusive",
          });
        } else {
          await view.locator("#play").click();
          for (let k = 1; k <= 6; k++) {
            await page.waitForTimeout(350);
            await snap("sample" + k);
          }
          out.checks.push({
            name: "Advance through six requested walk frames",
            status: "inconclusive",
          });
        }
      } else {
        const range = { luna: "#scrub", sol: "#time", astra: "#timeline" }[
          model
        ];
        if (range) {
          for (const [label, fraction] of [
            ["start", 0],
            ["quarter", 0.25],
            ["half", 0.5],
            ["threequarter", 0.75],
            ["end", 1],
          ]) {
            await view.locator(range).evaluate((el, f) => {
              el.value = String(
                Number(el.min) + (Number(el.max) - Number(el.min)) * f,
              );
              el.dispatchEvent(new Event("input", { bubbles: true }));
              el.dispatchEvent(new Event("change", { bubbles: true }));
            }, fraction);
            await page.waitForTimeout(180);
            await snap(label);
          }
        } else {
          await view.locator("#play").click();
          for (let k = 1; k <= 6; k++) {
            await page.waitForTimeout(450);
            await snap("sample" + k);
          }
        }
        out.checks.push({
          name: "Observe the shoulder strap throughout the turn",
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

import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "../scripts/replay-inputs.mjs";
import { browserArgs } from "../scripts/browser-args.mjs";
import fs from "node:fs";
const output = process.env.RENDERFOLIO_EVIDENCE_DIR || ".private";
fs.mkdirSync(output, { recursive: true });
const specs = { luna: "#game", terra: "#game", sol: "#view", astra: "#view" };
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const { run, source, input } of replayInputs(["342"]).values()) {
    const model = run.id.split("/")[1],
      page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        serviceWorkers: "block",
      }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
    const out = {
      id: "342",
      model,
      sha256: run.sha256,
      errors,
      checks: [],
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
      await view.locator(specs[model]).waitFor({ timeout: 60000 });
      await page.waitForTimeout(1800);
      const capture = async (label) =>
        page.screenshot({
          path: output + "/342-" + model + "-pointer-" + label + ".jpg",
          type: "jpeg",
          quality: 84,
        });
      await capture("start");
      const box = view.locator("#collision");
      const before = await box.evaluate((el) => ({
        checked: el.checked,
        pressed: el.getAttribute("aria-pressed"),
        text: el.innerText,
      }));
      await box.click();
      await page.waitForTimeout(350);
      const after = await box.evaluate((el) => ({
        checked: el.checked,
        pressed: el.getAttribute("aria-pressed"),
        text: el.innerText,
      }));
      out.overlay = { before, after };
      await capture("overlay");
      out.checks.push({
        name: "Toggle collision control",
        status:
          JSON.stringify(before) !== JSON.stringify(after)
            ? "passed"
            : "inconclusive",
      });
      const controls = {
        luna: ['[data-key="right"]', '[data-key="jump"]', '[data-key="left"]'],
        terra: ["#right", "#jump", "#left"],
        sol: ["#right", "#jump", "#left"],
        astra: [
          '[data-key="ArrowRight"]',
          '[data-key="Space"]',
          '[data-key="ArrowLeft"]',
        ],
      }[model];
      async function hold(selector, ms) {
        const button = view.locator(selector).first();
        await button.scrollIntoViewIfNeeded();
        const b = await button.boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(ms);
        await page.mouse.up();
      }
      await hold(controls[0], 1600);
      await capture("right");
      await hold(controls[1], 110);
      await capture("jump");
      await hold(controls[2], 1300);
      await capture("left");
      out.checks.push({
        name: "Move along the slope and jump",
        status: "inconclusive",
      });
    } catch (e) {
      out.exception = e.message.split("\n")[0].slice(0, 240);
    } finally {
      fs.writeFileSync(
        output + "/342-" + model + "-pointer.json",
        JSON.stringify(out, null, 2) + "\n",
      );
      console.log(model, JSON.stringify(out.checks), out.exception || "");
      await page.close();
    }
  }
} finally {
  await browser.close();
}

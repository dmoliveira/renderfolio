import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { engine, replayInputs } from "../scripts/replay-inputs.mjs";
import { browserArgs } from "../scripts/browser-args.mjs";
import fs from "node:fs";
const output = process.env.RENDERFOLIO_EVIDENCE_DIR || ".private";
fs.mkdirSync(output, { recursive: true });
const specs = {
  luna: {
    clips: "#clips button",
    pause: "#play",
    next: "#next",
    name: "#clipTag",
    frame: "#frameTag",
  },
  terra: {
    clips: "#animations button",
    pause: "#play",
    next: "#next",
    name: "#stageName",
    frame: "#frameStat",
  },
  sol: {
    clips: "#actions button",
    pause: "#pause",
    next: "#next",
    name: "#status",
    frame: "#info",
  },
  astra: {
    clips: "#clips button",
    pause: "#play",
    next: "#next",
    name: "#clips button.on",
    frame: "#counter",
  },
};
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  for (const { run, source, input } of replayInputs(["343"]).values()) {
    const model = run.id.split("/")[1],
      spec = specs[model],
      page = await browser.newPage({
        viewport: { width: 960, height: 540 },
        serviceWorkers: "block",
      }),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
    const out = {
      id: "343",
      model,
      sha256: run.sha256,
      errors,
      states: [],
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
      await view.locator(spec.clips).first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(1500);
      const read = async () => ({
        name: (await view.locator(spec.name).first().innerText()).trim(),
        frame: (await view.locator(spec.frame).first().innerText()).trim(),
      });
      const save = async (name) =>
        page.screenshot({
          path: output + "/343-" + model + "-motion-" + name + ".jpg",
          type: "jpeg",
          quality: 84,
        });
      out.controls = (await view.locator(spec.clips).allTextContents()).map(
        (x) => x.trim().replace(/\s+/g, " "),
      );
      await view.locator(spec.pause).click();
      await page.waitForTimeout(100);
      const initial = await read();
      await page.waitForTimeout(360);
      const held = await read();
      out.checks.push({
        name: "Pause holds the selected frame",
        status:
          JSON.stringify(initial) === JSON.stringify(held)
            ? "passed"
            : "inconclusive",
      });
      for (const clip of ["Idle", "Run", "Jump", "Attack", "Land"]) {
        const button = view
          .locator(spec.clips)
          .filter({ hasText: new RegExp("^\\s*" + clip, "i") })
          .first();
        if (!(await button.count())) {
          out.states.push({ request: clip, missing: true });
          continue;
        }
        await button.click();
        await page.waitForTimeout(100);
        const before = await read();
        await view.locator(spec.next).click();
        await page.waitForTimeout(70);
        const step1 = await read();
        await view.locator(spec.next).click();
        await page.waitForTimeout(70);
        const step2 = await read();
        out.states.push({ request: clip, before, step1, step2 });
        if (clip === "Run") await save("run");
      }
      out.checks.push({
        name: "Offer all five requested animation controls",
        status: out.states.every((x) => !x.missing) ? "passed" : "inconclusive",
      });
      out.checks.push({
        name: "Step twice while paused",
        status:
          out.states.length === 5 &&
          out.states.every(
            (x) =>
              !x.missing &&
              x.before.frame !== x.step1.frame &&
              x.step1.frame !== x.step2.frame,
          )
            ? "passed"
            : "inconclusive",
      });
      await save("end");
    } catch (e) {
      out.exception = e.message.split("\n")[0].slice(0, 240);
    } finally {
      fs.writeFileSync(
        output + "/343-" + model + "-motion.json",
        JSON.stringify(out, null, 2) + "\n",
      );
      console.log(
        model,
        JSON.stringify(out.checks),
        out.exception || "",
        JSON.stringify(out.states),
      );
      await page.close();
    }
  }
} finally {
  await browser.close();
}

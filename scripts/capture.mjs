import { sourceText } from "../src/source.js";
import { probe } from "./probe.js";
import { chromium } from "playwright";
import fs from "node:fs";
import { frame } from "../src/frame.js";
const tasks = JSON.parse(fs.readFileSync("prompts/index.json"));
const vendor = fs.readFileSync("public/three.js", "utf8");
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const file of fs.globSync("public/runs/*/*/*/source.json")) {
    const base = file.slice(0, -11);
    const task = tasks.find((t) => t.id === file.split("/")[2]);
    if (
      process.argv.includes("--games") &&
      !(task?.game || task?.class === "Games")
    )
      continue;
    if (process.argv.includes("--sprites") && task?.rules !== "sprites")
      continue;
    if (process.argv.includes("--art") && task?.rules !== "art") continue;
    if (
      fs.existsSync(base + "preview.jpg") &&
      !process.argv.includes("--refresh")
    )
      continue;
    const record = JSON.parse(fs.readFileSync(file));
    const asset = task?.asset
      ? (task.asset.endsWith(".wav")
          ? "data:audio/wav;base64,"
          : "data:image/png;base64,") +
        fs.readFileSync("public/" + task.asset).toString("base64")
      : undefined;
    const html = sourceText(record, asset);
    const data = JSON.parse(fs.readFileSync(base + "metadata.json"));
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
    try {
      await p.addInitScript(probe);
      await p.route("**/*", (route) => route.abort());
      p.on("pageerror", (e) => errors.push(e.message));
      const start = Date.now();
      await p.setContent(
        '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      await p
        .locator("iframe")
        .evaluate(
          (f, source) => (f.srcdoc = source),
          frame(
            html,
            vendor,
            task?.controls || task?.game || task?.class === "Games",
            asset,
            task?.asset?.split("/").pop(),
          ),
        );
      const canvas = p
        .frameLocator("iframe")
        .locator(
          ["art", "benchmark", "grand"].includes(task?.rules)
            ? "canvas, svg, body"
            : "canvas",
        )
        .first();
      const visible = await canvas.waitFor({ timeout: 20000 }).then(
        () => true,
        () => false,
      );
      const ready = visible ? Date.now() - start : null;
      if (task?.game || task?.class === "Games") {
        await p.waitForTimeout(950);
        await p.screenshot({
          path: base + "preview.jpg",
          quality: 90,
          timeout: 25000,
        });
      }
      await p.waitForTimeout(task?.class === "Games" ? 2650 : 3600);
      const stats = await p
        .frames()[1]
        .evaluate(() => window.__rfStats?.() || {});
      if (!(task?.game || task?.class === "Games"))
        await p.screenshot({
          path: base + "preview.jpg",
          quality: 90,
          timeout: 25000,
        });

      data.test = {
        ...stats,
        browser: "Chromium " + browser.version(),
        ...(task?.rules === "art" ? { visibleMs: ready } : { canvasMs: ready }),
        errors: errors.length,
        ...(errors.length ? { firstError: errors[0].slice(0, 160) } : {}),
      };
      fs.writeFileSync(
        base + "metadata.json",
        JSON.stringify(data, null, 2) + "\n",
      );
      console.log(base, ready, stats, errors.slice(0, 2));
    } catch (e) {
      console.log(file, e.message.slice(0, 120), errors.slice(0, 2));
    } finally {
      await p.close();
    }
  }
} finally {
  await browser.close();
}

// Recheck saved audio submissions without changing their source or metadata.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { sourceText } from "../src/source.js";
import { checkAudioTransport, installAudioMeter } from "./audio-transport.mjs";

const ids = process.argv.slice(2);
if (!ids.length || ids.some((id) => !/^\d{3}\/[a-z0-9-]+\/\d+$/.test(id))) {
  throw new Error("Pass one or more run IDs, such as 100/luna/01");
}
const tasks = JSON.parse(fs.readFileSync("prompts/index.json", "utf8"));
const vendor = fs.readFileSync("public/three.js", "utf8");
const browser = await chromium.launch({
  args: ["--mute-audio", "--enable-unsafe-swiftshader"],
});
let failed = false;
try {
  for (const id of ids) {
    const [number] = id.split("/");
    const task = tasks.find((row) => row.id === number);
    if (!task) throw new Error("Unknown prompt " + number);
    const asset = task.asset
      ? `data:${task.asset.endsWith(".wav") ? "audio/wav" : "image/png"};base64,` +
        fs.readFileSync("public/" + task.asset).toString("base64")
      : undefined;
    const source = sourceText(
      JSON.parse(fs.readFileSync("public/runs/" + id + "/source.json", "utf8")),
      asset,
    );
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    const pageErrors = [];
    page.on("pageerror", (error) =>
      pageErrors.push(error.message.slice(0, 300)),
    );
    try {
      await page.route("**/*", (route) => route.abort());
      await page.addInitScript(installAudioMeter);
      await page.setContent(
        '<iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      await page
        .locator("iframe")
        .evaluate(
          (element, src) => (element.srcdoc = src),
          frame(
            source,
            vendor,
            !!(task.game || task.controls),
            asset,
            task.asset && path.basename(task.asset),
          ),
        );
      const view = page.frames()[1];
      await view.locator("body").waitFor({ timeout: 24000 });
      await page.waitForTimeout(1000);
      const result = await checkAudioTransport(view, page, number);
      result.errors.push(...pageErrors);
      console.log(id, JSON.stringify(result));
      if (!result.checked || !result.stopChecked || result.errors.length)
        failed = true;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;

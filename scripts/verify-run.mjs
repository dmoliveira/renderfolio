import { embeddedReference } from "./asset-check.mjs";
import { browserArgs } from "./browser-args.mjs";
import { checkAudioTransport, installAudioMeter } from "./audio-transport.mjs";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { probe } from "./probe.js";

const [folder, id] = process.argv.slice(2);
const task = JSON.parse(fs.readFileSync("prompts/index.json")).find(
  (t) => t.id === id,
);
const vendor = fs.readFileSync("public/three.js", "utf8");
const source = fs.readFileSync(path.join(folder, "work/index.html"), "utf8");
const image =
  task.asset &&
  (task.asset.endsWith(".wav")
    ? "data:audio/wav;base64,"
    : "data:image/png;base64,") +
    fs.readFileSync("public/" + task.asset).toString("base64");
const game = task.game || task.class === "Games";
const gpuCapture = process.env.RENDERFOLIO_CAPTURE_GPU === "1";
const browser = await chromium.launch({
  args: gpuCapture
    ? [...browserArgs, "--mute-audio"]
    : ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.addInitScript(probe);
  if (["082", "083", "122", "123"].includes(id))
    await page.addInitScript(installAudioMeter);
  await page.route("**/*", (route) => route.abort());
  const errors = new Set();
  const embedded =
    task.asset?.endsWith(".png") &&
    !source.includes(path.basename(task.asset)) &&
    !source.includes(image.split(",")[1])
      ? await embeddedReference(page, image, task.panel, source)
      : null;
  page.on("pageerror", (e) => errors.add(e.message.slice(0, 300)));
  page.on("console", (msg) => {
    if (
      msg.type() === "error" &&
      /Refused|Failed to load|WebGL:|THREE.WebGLProgram|Content Security/.test(
        msg.text(),
      )
    )
      errors.add(msg.text().slice(0, 300));
  });
  await page.setContent(
    '<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
  );
  const start = Date.now();
  await page.locator("iframe").evaluate(
    (el, html) => {
      el.srcdoc = html;
    },
    frame(
      source,
      vendor,
      !!(game || task.controls),
      image,
      task.asset?.split("/").pop(),
    ),
  );
  const view = page.frames()[1];
  // Complex scenes can block the main thread on their first software-rendered
  // frame. Allow setup to finish before the unchanged observation window.
  await view.locator("body").waitFor({ state: "attached", timeout: 60000 });
  await view.waitForFunction(
    () =>
      document.querySelector("canvas,svg,img") ||
      document.body?.innerText.trim(),
    null,
    { timeout: 30000 },
  );
  const visibleMs = Date.now() - start;
  await page.waitForTimeout(game ? 1100 : 2700);
  const preview = await page.screenshot({
    type: "jpeg",
    quality: 86,
    timeout: 45000,
  });
  const colors = await page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = "data:image/jpeg;base64," + data;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 135;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(picture, 0, 0, 240, 135);
    const pixels = ctx.getImageData(0, 0, 240, 135).data;
    const palette = new Set();
    for (let i = 0; i < pixels.length; i += 4)
      palette.add(
        (pixels[i] >> 3) * 1024 +
          (pixels[i + 1] >> 3) * 32 +
          (pixels[i + 2] >> 3),
      );
    return palette.size;
  }, preview.toString("base64"));
  if (colors < 6) errors.add("Preview is nearly blank");
  if (game) {
    await page.locator("iframe").focus();
    await page.keyboard.press("Space");
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(500);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.press("r");
    await page.waitForTimeout(250);
  }
  if (
    task.asset &&
    (await view.evaluate(() =>
      Array.from(document.images).some((i) => i.complete && !i.naturalWidth),
    ))
  )
    errors.add("Missing image");
  let audio;
  if (["082", "083", "122", "123"].includes(id)) {
    audio = await checkAudioTransport(view, page, id);
    for (const issue of audio.errors) errors.add(issue);
  }
  const stats = await view.evaluate(() => window.__rfStats?.() || {});
  fs.writeFileSync(path.join(folder, "preview.jpg"), preview);
  fs.writeFileSync(
    path.join(folder, "validation.json"),
    JSON.stringify({
      test: {
        ...stats,
        browser: "Chromium " + browser.version(),
        ...(gpuCapture
          ? {
              captureMode:
                process.platform === "darwin"
                  ? "GPU-assisted Chromium (Metal requested)"
                  : "GPU-assisted Chromium",
              performanceReliable: false,
            }
          : {}),
        visibleMs,
        ...(audio
          ? {
              audio: {
                checked: audio.checked,
                stopChecked: audio.stopChecked ?? false,
                testedAt: new Date().toISOString(),
              },
            }
          : {}),
        errors: errors.size,
      },
      errors: [...errors],
      embedded,
      colors,
    }),
  );
} finally {
  await browser.close();
}

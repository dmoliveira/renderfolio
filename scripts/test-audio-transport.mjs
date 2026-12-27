// Run after installing Playwright's Chromium. No audible output is produced.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { frame } from "../src/frame.js";
import { checkAudioTransport, installAudioMeter } from "./audio-transport.mjs";

const examples = [
  {
    name: "working play-sound transport",
    html: `<button id="go">Play sound</button><button id="stop">Stop sound</button><script>
      let ctx, osc;
      document.getElementById("go").onclick=()=>{ctx=new AudioContext();osc=ctx.createOscillator();osc.frequency.value=220;osc.connect(ctx.destination);osc.start()};
      document.getElementById("stop").onclick=()=>{osc.stop();ctx.suspend()};
    </script>`,
    checked: true,
    stopChecked: true,
    errors: [],
  },
  {
    name: "silent failed transport",
    html: `<button id="go">Start sound</button><button id="stop">Stop sound</button><script>document.getElementById("go").onclick=()=>{};document.getElementById("stop").onclick=()=>{};</script>`,
    checked: true,
    stopChecked: true,
    errors: ["No audio output after starting"],
  },
  {
    name: "unrecognized control",
    html: "<button>Launch</button>",
    checked: false,
    stopChecked: undefined,
    errors: [],
  },
];
for (const label of ["Listen", "Play music"]) {
  examples.push({
    ...examples[0],
    name: `working ${label} transport`,
    html: examples[0].html.replace("Play sound", label),
  });
}
const browser = await chromium.launch({ args: ["--mute-audio"] });
try {
  for (const example of examples) {
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    try {
      await page.addInitScript(installAudioMeter);
      await page.setContent(
        '<iframe sandbox="allow-scripts" width="960" height="540"></iframe>',
      );
      await page
        .locator("iframe")
        .evaluate((el, src) => (el.srcdoc = src), frame(example.html, ""));
      const view = page.frames()[1];
      await view.locator("body").waitFor();
      const { checked, stopChecked, errors } = await checkAudioTransport(
        view,
        page,
        "083",
      );
      assert.equal(checked, example.checked, example.name);
      assert.equal(stopChecked, example.stopChecked, example.name);
      assert.deepEqual(errors, example.errors, example.name);
      console.log("Passed", example.name);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

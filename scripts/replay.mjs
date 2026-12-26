import { browserArgs } from "./browser-args.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { unzipSync, strFromU8 } from "fflate";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const base = process.argv[2] || "http://127.0.0.1:4285/";
const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "renderfolio-replay-"));
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const p = await browser.newPage({ acceptDownloads: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 150)));
  p.setDefaultTimeout(45000);
  for (const [id, model] of [
    ["011", "luna"],
    ["015", "luna"],
    ["304", "luna"],
    ["874", null],
  ]) {
    const run = catalog.runs.find((r) => r.id === id + "/" + model + "/01");
    const detail = run?.id || "prompt";
    await p.goto(base + "?prompt=" + id + "&detail=" + detail);
    const button = p.getByRole("button", {
      name: run ? "Download run" : "Download kit",
    });
    await button.waitFor();
    console.log("Testing", detail);
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      button.click(),
    ]).catch(async (error) => {
      console.log(await p.locator('[role="alert"]').allTextContents(), errors);
      throw error;
    });
    const bytes = fs.readFileSync(await download.path());
    await download.delete();
    const files = unzipSync(bytes);
    const manifest = JSON.parse(strFromU8(files["manifest.json"]));
    assert.equal(manifest.viewer, "viewer.html");
    assert.equal(manifest.submission, run?.id);
    for (const [file, hash] of Object.entries(manifest.sha256))
      assert.equal(digest(files[file]), hash, file);
    if (run) {
      assert.deepEqual(
        JSON.parse(strFromU8(files["submission/metadata.json"])),
        run,
      );
      assert.equal(digest(files["submission/index.html.txt"]), run.sha256);
    } else {
      assert(!Object.keys(files).some((k) => k.startsWith("submission/")));
    }
    // Controller mappings are a gallery feature. Replays carry only the
    // archived result, its inputs and the standard offline runtime.
    assert(!strFromU8(files["viewer.html"]).includes("renderfolioController"));
    const viewer = path.join(folder, "viewer.html");
    fs.writeFileSync(viewer, files["viewer.html"]);
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(viewer).href);
    assert.equal(
      await p.locator("h1").innerText(),
      id + " · " + manifest.title,
    );
    if (run) {
      await p.locator("#play").click();
      await p
        .frameLocator("iframe")
        .locator("canvas,svg")
        .first()
        .waitFor({ state: "attached" });
    } else {
      assert.equal(await p.locator("#play").isVisible(), false);
      await p.setInputFiles("#file", {
        name: "index.html",
        mimeType: "text/html",
        buffer: Buffer.from(
          '<body><script>fetch("input.wav").then(r=>r.arrayBuffer()).then(a=>new AudioContext().decodeAudioData(a)).then(b=>document.body.textContent=THREE.REVISION+" ~ "+b.duration+"s")<\/script></body>',
        ),
      });
      await p.frameLocator("iframe").getByText("188 ~ 8s").waitFor();
    }
    assert.equal(
      await p.locator("iframe").getAttribute("sandbox"),
      "allow-scripts",
    );
    assert.deepEqual(
      await p.frames()[1].evaluate(() => [innerWidth, innerHeight]),
      [960, 540],
    );
    assert(
      await p
        .locator("iframe")
        .evaluate((el) => !el.srcdoc.includes("renderfolioController")),
    );
    await p.click("#stop");
    assert.equal(await p.locator("iframe").count(), 0);
    await p.click("#restart");
    assert.equal(await p.locator("iframe").count(), 1);
    await p.click("#stop");
    await p.context().setOffline(false);
    console.log("Offline replay passed", detail, bytes.length);
  }
  await p.route("**/runs/011/luna/01/source.json", (route) =>
    route.fulfill({ json: "<body>changed</body>" }),
  );
  await p.goto(base + "?prompt=011&detail=011/luna/01");
  await p.getByRole("button", { name: "Download run" }).click();
  await p.getByText("Checksum failed for index.html").waitFor();
  assert.deepEqual(errors, []);
  console.log("Changed submission rejected.");
} finally {
  await browser.close();
  fs.rmSync(folder, { recursive: true, force: true });
}

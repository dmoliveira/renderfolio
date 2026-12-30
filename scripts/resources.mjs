import { openSection } from "./section-nav.mjs";
import { pickCatalog } from "./catalog-picker.mjs";
import { browserArgs } from "./browser-args.mjs";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "playwright";
import { unzipSync, strFromU8 } from "fflate";
import { frame } from "../src/frame.js";
const base = process.argv[2] || "http://127.0.0.1:4285/";
const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const browser = await chromium.launch({ args: browserArgs });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    acceptDownloads: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(30000);
  const every = process.argv.includes("--all");
  const ids = every
    ? catalog.prompts.map((p) => p.id)
    : ["001", "015", "016", "059", "304", "777", "874", "881"];
  for (const [index, id] of ids.entries()) {
    const prompt = catalog.prompts.find((p) => p.id === id);
    const url = base + "?prompt=" + id + "&detail=prompt";
    if (!every || index % 30 === 0) await page.goto(url);
    else
      await page.evaluate((next) => {
        history.replaceState({}, "", next);
        dispatchEvent(new PopStateEvent("popstate"));
      }, url);
    await page.waitForFunction(
      (text) => document.querySelector(".prompt-text")?.textContent === text,
      prompt.text,
    );
    assert.equal(await page.locator(".prompt-text").textContent(), prompt.text);
    if (prompt.panel) assert.equal(await page.locator(".sheet b").count(), 1);
    if (prompt.asset?.endsWith(".wav"))
      assert.equal(await page.locator(".asset-box audio").count(), 1);
    const button = page.getByRole("button", { name: "Download kit" });
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 60000 }),
      button.click(),
    ]).catch(async (error) => {
      console.error(
        "Kit failure",
        id,
        page.url(),
        errors,
        await page.locator('.brief [role="status"]').allTextContents(),
      );
      throw error;
    });
    assert.equal(download.suggestedFilename(), "renderfolio-" + id + ".zip");
    const archive = unzipSync(fs.readFileSync(await download.path()));
    const manifest = JSON.parse(strFromU8(archive["manifest.json"]));
    assert.equal(manifest.prompt, id);
    assert.equal(manifest.rules, "prompts/" + prompt.rules + ".md");
    assert.equal(strFromU8(archive["prompt.md"]), prompt.text);
    assert.equal(hash(archive["prompt.md"]), prompt.hash);
    assert.equal(
      manifest.input,
      prompt.asset ? path.basename(prompt.asset) : null,
    );
    if (prompt.asset)
      assert.equal(hash(archive[manifest.input]), prompt.assetHash);
    for (const [file, digest] of Object.entries(manifest.sha256))
      assert.equal(hash(archive[file]), digest);
    assert.equal(
      hash(archive["three.js"]),
      hash(fs.readFileSync("public/three.js")),
    );
    assert.ok(archive["README.md"] && archive["three-LICENSE.txt"]);
    assert.equal(manifest.viewer, "viewer.html");
    const viewer = strFromU8(archive["viewer.html"]);
    const payload = JSON.parse(
      viewer.split('id="kit">')[1].split("</script>")[0],
    );
    assert(!payload.run);
    assert.equal(hash(payload.vendor), hash(archive["three.js"]));
    assert.equal(payload.title, id + " · " + prompt.name);
    if (prompt.asset) {
      assert.equal(payload.filename, manifest.input);
      assert.equal(
        hash(Buffer.from(payload.asset.split(",")[1], "base64")),
        prompt.assetHash,
      );
    } else assert.equal(payload.asset, undefined);
    assert(!Object.keys(archive).some((k) => k.startsWith("submission/")));
    await download.delete();
    if (every && ((index + 1) % 50 === 0 || index + 1 === ids.length))
      console.log(index + 1, "of", ids.length, "kits checked");
  }
  await page.route("**/assets/777/input.png", (r) =>
    r.fulfill({ body: "broken" }),
  );
  await page.goto(base + "?prompt=777&detail=prompt");
  await page.getByRole("button", { name: "Download kit" }).click();
  await page.getByText("Checksum failed for input.png").waitFor();
  await page.unroute("**/assets/777/input.png");
  await page.goto(base + "?tab=Prompts");
  await pickCatalog(page, "Input type", "Audio files");
  assert.equal(await page.locator(".prompt-shelf article").count(), 10);
  await page.getByRole("searchbox").fill("voice in the rain");
  assert.equal(await page.locator(".prompt-shelf article").count(), 1);
  await page.locator(".open-brief").click();
  assert.equal(new URL(page.url()).searchParams.get("prompt"), "880");
  await page.keyboard.press("/");
  await page.waitForSelector(".quick input");
  assert.equal(
    await page
      .locator(".quick input")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page.keyboard.type("09-34");
  await page.keyboard.press("Enter");
  await page.waitForSelector("h1:text-is('Mirror Test')");
  await openSection(page, "Progress");
  await pickCatalog(page, "Run status", "All four verified");
  assert.equal(
    await page
      .locator(".matrix-table tbody tr")
      .first()
      .locator("td.verified")
      .count(),
    4,
  );
  await page
    .locator(".matrix-table tr")
    .filter({ hasText: "011" })
    .locator("td.verified button")
    .first()
    .click();
  await page.waitForSelector("dialog .stage");
  await page.goto("about:blank");
  await page.setContent('<iframe sandbox="allow-scripts"></iframe>');
  for (const kind of ["874", "015", "304"]) {
    const item = catalog.prompts.find((p) => p.id === kind);
    const name = path.basename(item.asset);
    const wav = name.endsWith("wav");
    const source = wav
      ? '<script>fetch("input.wav").then(r=>r.arrayBuffer()).then(a=>new AudioContext().decodeAudioData(a)).then(b=>document.body.textContent=b.duration)<\/script>'
      : '<body><script>const i = new Image(); i.onload=()=>document.body.textContent=i.naturalWidth; i.src="./' +
        name +
        '";<\/script></body>';
    const data =
      "data:" +
      (wav ? "audio/wav" : "image/png") +
      ";base64," +
      fs.readFileSync("public/" + item.asset).toString("base64");
    const doc = frame(source, "", false, data, name);
    await page
      .locator("iframe")
      .evaluate((el, html) => (el.srcdoc = html), doc);
    await page
      .frameLocator("iframe")
      .locator("body")
      .getByText(wav ? "8" : /^[1-9][0-9]{2,}$/)
      .waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    ids.length +
      " verified ZIPs, corrupt asset rejection, library search, progress links and sandboxed PNG/WAV inputs passed.",
  );
} finally {
  await browser.close();
}

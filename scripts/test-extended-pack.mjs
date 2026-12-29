// Exercise the same challenge and model under both archived time limits.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [id, rules, limit] of [
    ["181/terra/01", "benchmark", 300],
    ["181/terra/02", "benchmark-10m", 600],
  ]) {
    const run = catalog.runs.find((item) => item.id === id);
    await page.goto(base + "?prompt=181&detail=" + id, {
      waitUntil: "domcontentloaded",
    });
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download run" }).click(),
    ]);
    const files = unzipSync(fs.readFileSync(await download.path()));
    await download.delete();
    const manifest = JSON.parse(strFromU8(files["manifest.json"]));
    assert.equal(manifest.submission, id);
    assert.equal(manifest.brief, "prompts/181.md");
    assert.equal(manifest.rules, "prompts/" + rules + ".md");
    assert.equal(manifest.target.limitSeconds, limit);
    const promptText =
      fs.readFileSync(manifest.brief, "utf8") +
      "\n" +
      fs.readFileSync(manifest.rules, "utf8");
    assert.equal(strFromU8(files["prompt.md"]), promptText);
    assert.equal(hash(promptText), run.promptHash);
    assert.equal(hash(files["submission/index.html.txt"]), run.sha256);
    assert.deepEqual(
      JSON.parse(strFromU8(files["submission/metadata.json"])),
      run,
    );
    for (const [file, digest] of Object.entries(manifest.sha256))
      assert.equal(hash(files[file]), digest, file);
    assert.ok(
      strFromU8(files["README.md"]).includes(limit + "-second wall clock"),
    );
    const conditions = page.getByText("Ten-minute prompt and conditions");
    if (limit === 600) {
      assert.equal(run.protocol, "benchmark-10m-v1");
      await page.getByText(/Frame-rate measurements are omitted/).waitFor();
      await conditions.click();
      await page
        .getByText(/This separate iteration uses a ten-minute limit/)
        .waitFor();
      assert.equal(
        await page.locator(".prompt-text").textContent(),
        promptText,
      );
    } else assert.equal(await conditions.count(), 0);
    console.log(
      id,
      "preserves the prompt, rules, submission and",
      limit,
      "second limit",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

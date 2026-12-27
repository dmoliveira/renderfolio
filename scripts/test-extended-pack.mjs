// Verify that a run download contains the exact extended prompt and limit.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { chromium } from "playwright";
import { browserArgs } from "./browser-args.mjs";

const base = process.argv[2] || "http://127.0.0.1:4278/";
assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname));
const task = JSON.parse(fs.readFileSync("public/catalog.json")).prompts.find(
  (item) => item.id === "181",
);
const promptText =
  fs.readFileSync("prompts/181.md", "utf8") +
  "\n" +
  fs.readFileSync("prompts/benchmark-10m.md", "utf8");
const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");
const source = "<!doctype html><p>fixture</p>";
const run = {
  id: "181/luna/02",
  prompt: "181",
  model: "gpt-6-luna",
  company: "OpenAI",
  name: "Luna",
  agent: "Codex",
  effort: "xhigh",
  started: "2026-12-27T00:00:00Z",
  seconds: 590,
  bytes: Buffer.byteLength(source),
  lines: 1,
  input: null,
  output: null,
  cached: null,
  reasoning: null,
  total: null,
  calls: null,
  cost: null,
  variant: "10-minute matched run",
  interruption: "Ten-minute limit",
  iteration: 2,
  protocol: "benchmark-10m-v1",
  promptText,
  promptHash: hash(promptText),
  limitSeconds: 600,
  sha256: hash(source),
  test: { errors: 0, performanceReliable: false },
};
const browser = await chromium.launch({
  args: [...browserArgs, "--mute-audio"],
});
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.route("**/runs/181/luna/02/source.json", (route) =>
    route.fulfill({ json: source }),
  );
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.evaluate(
      async ({ task, run }) => {
        const { downloadPrompt } = await import("/src/pack.ts");
        await downloadPrompt(task, {}, run);
      },
      { task, run },
    ),
  ]);
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const files = unzipSync(Buffer.concat(chunks));
  assert.equal(strFromU8(files["prompt.md"]), promptText);
  assert.match(strFromU8(files["README.md"]), /600-second wall clock/);
  assert.equal(
    JSON.parse(strFromU8(files["submission/metadata.json"])).promptHash,
    run.promptHash,
  );
  console.log(
    "Extended run download preserves the exact prompt and 600-second limit",
  );
  const catalog = JSON.parse(fs.readFileSync("public/catalog.json"));
  catalog.runs.push(run);
  const compare = await browser.newPage();
  await compare.route("**/catalog.json", (route) =>
    route.fulfill({ json: catalog }),
  );
  await compare.route("**/runs/181/luna/02/source.json", (route) =>
    route.fulfill({ json: source }),
  );
  await compare.goto(base + "?prompt=181&detail=181/luna/02", {
    waitUntil: "domcontentloaded",
  });
  await compare.getByText(/Frame-rate measurements are omitted/).waitFor();
  await compare.getByText("Ten-minute prompt and conditions").click();
  await compare
    .getByText(/This separate iteration uses a ten-minute limit/)
    .waitFor();
  await compare
    .locator(".prompt-text")
    .filter({ hasText: "ten minutes" })
    .waitFor();
  console.log(
    "Extended run details display the exact prompt and separate conditions",
  );
} finally {
  await browser.close();
}

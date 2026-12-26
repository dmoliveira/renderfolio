import { strToU8, zipSync } from "fflate";
import engine from "../prompts/engine.json";
import type { Matrix, Prompt } from "./types";

async function digest(bytes: Uint8Array) {
  const data = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(data), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

export async function downloadPrompt(prompt: Prompt, models: Matrix["models"]) {
  const files: Record<string, Uint8Array> = {
    "prompt.md": strToU8(prompt.text),
  };
  const hashes: Record<string, string> = { "prompt.md": prompt.hash };
  const asset = prompt.asset?.split("/").pop();
  const sources: Record<string, string> = Object.fromEntries(
    Object.keys(engine.files).map((name) => [name, name]),
  );
  Object.assign(hashes, engine.files);
  if (asset && prompt.asset && prompt.assetHash) {
    sources[asset] = prompt.asset;
    hashes[asset] = prompt.assetHash;
  }
  await Promise.all(
    Object.entries(hashes).map(async ([name, hash]) => {
      if (!files[name]) {
        const response = await fetch("./" + sources[name]);
        if (!response.ok) throw new Error("Could not load " + name);
        files[name] = new Uint8Array(await response.arrayBuffer());
      }
      if ((await digest(files[name])) !== hash)
        throw new Error("Checksum failed for " + name);
    }),
  );
  const limit = ["grand", "sprites"].includes(prompt.rules)
    ? 600
    : prompt.rules === "common"
      ? null
      : 300;
  const manifest = {
    format: 1,
    prompt: prompt.id,
    title: prompt.name,
    idea: prompt.idea,
    collection: prompt.collection,
    area: prompt.class,
    topic: prompt.subclass,
    brief: "prompts/" + prompt.id + ".md",
    rules: "prompts/" + prompt.rules + ".md",
    instructions: "prompt.md",
    input: asset ?? null,
    source: prompt.asset,
    ...(prompt.panel
      ? {
          panel: {
            row: prompt.panel[0],
            column: prompt.panel[1],
            origin: 1,
            columns: 4,
            rows: 3,
          },
        }
      : {}),
    runtime: {
      three: engine.version,
      viewport: [960, 540],
      sandbox: "allow-scripts",
    },
    target: { models, effort: "xhigh", limitSeconds: limit },
    sha256: hashes,
  };
  files["manifest.json"] = strToU8(JSON.stringify(manifest, null, 2) + "\n");
  files["README.md"] = strToU8(
    [
      "# Renderfolio " + prompt.id + " · " + prompt.name,
      "",
      "1. Start in a clean, isolated folder containing three.js" +
        (asset ? " and " + asset : "") +
        ". Keep the file names unchanged.",
      "2. Send the complete contents of prompt.md to the model in one turn." +
        (asset?.endsWith(".png")
          ? " Attach " + asset + " as an image as well."
          : ""),
      "3. Ask for index.html in the same folder. " +
        (limit
          ? "Use the " + limit + "-second wall clock."
          : "The original prompt did not set a wall clock.") +
        " Record the exact model, reasoning effort, time and reported usage.",
      "4. Inspect the generated file in a scripts-only iframe. Use the Renderfolio repository viewer to inject local assets and test at 960 × 540.",
      "",
      "manifest.json records SHA-256 digests of the prompt, input and pinned Three.js runtime. The prompt already includes the shared rules. Generation is stochastic.",
      "",
      "https://github.com/dmoliveira/renderfolio/blob/main/docs/reproducing.md",
    ].join("\n") + "\n",
  );
  const blob = new Blob(
    [new Uint8Array(zipSync(files, { level: 6, mtime: new Date(2026, 0, 1) }))],
    { type: "application/zip" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "renderfolio-" + prompt.id + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

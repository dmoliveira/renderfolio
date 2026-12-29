import { strToU8, zipSync } from "fflate";
import engine from "../prompts/engine.json";
import frameScript from "./frame.js?raw";
import template from "./viewer.html?raw";
import { sourceText } from "./source";
import { readStatic } from "./static";
import type { Matrix, Prompt, Run } from "./types";

async function digest(bytes: Uint8Array) {
  const data = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(data), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

function dataURI(name: string, bytes: Uint8Array) {
  const mime = name.endsWith(".wav") ? "audio/wav" : "image/png";
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([new Uint8Array(bytes)], { type: mime }));
  });
}

export async function downloadPrompt(
  prompt: Prompt,
  models: Matrix["models"],
  run?: Run,
) {
  const files: Record<string, Uint8Array> = {
    "prompt.md": strToU8(run?.promptText ?? prompt.text),
  };
  const hashes: Record<string, string> = {
    "prompt.md": run?.promptHash ?? prompt.hash,
  };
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
        files[name] = new Uint8Array(
          await readStatic("./" + sources[name], (response) =>
            response.arrayBuffer(),
          ),
        );
      }
      if ((await digest(files[name])) !== hash)
        throw new Error("Checksum failed for " + name);
    }),
  );
  const rules =
    run?.protocol === "benchmark-10m-v1" ? "benchmark-10m" : prompt.rules;
  const limit =
    run?.limitSeconds ??
    (["grand", "sprites", "benchmark-10m"].includes(rules)
      ? 600
      : rules === "common"
        ? null
        : 300);
  const image = asset ? await dataURI(asset, files[asset]) : undefined;
  let submission;
  if (run) {
    if (run.prompt !== prompt.id || run.missing || run.test?.errors)
      throw Error("No verified source");
    const raw = await readStatic(
      "./runs/" + run.id + "/source.json",
      (response) => response.json(),
    );
    const source = sourceText(raw, image);
    const bytes = strToU8(source);
    if ((await digest(bytes)) !== run.sha256)
      throw Error("Checksum failed for index.html");
    files["submission/index.html.txt"] = bytes;
    hashes["submission/index.html.txt"] = run.sha256;
    files["submission/metadata.json"] = strToU8(
      JSON.stringify(run, null, 2) + "\n",
    );
    hashes["submission/metadata.json"] = await digest(
      files["submission/metadata.json"],
    );
    submission = { name: run.model + " · Run " + run.iteration, source };
  }
  const payload = JSON.stringify({
    title: prompt.id + " · " + prompt.name,
    asset: image,
    filename: asset,
    vendor: new TextDecoder().decode(files["three.js"]),
    controls: Boolean(prompt.controls || prompt.game),
    run: submission,
  }).replace(/</g, "\\u003c");
  const frameCode = frameScript
    .replace("export function frame", "function frame")
    .replace(/<\/script/gi, "<\\/script");
  // Replacement callbacks preserve literal dollar signs in user and engine code.
  files["viewer.html"] = strToU8(
    template
      .replace("__FRAME__", () => frameCode)
      .replace("__KIT__", () => payload),
  );
  hashes["viewer.html"] = await digest(files["viewer.html"]);
  const manifest = {
    format: 2,
    viewer: "viewer.html",
    submission: run?.id,
    prompt: prompt.id,
    title: prompt.name,
    idea: prompt.idea,
    collection: prompt.collection,
    area: prompt.class,
    topic: prompt.subclass,
    brief: "prompts/" + prompt.id + ".md",
    rules: "prompts/" + rules + ".md",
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
      "4. Open viewer.html in a browser and choose Open HTML to inspect the saved index.html at 960 × 540. The scripts-only frame uses the included runtime and inputs. No web server is needed.",
      ...(run
        ? [
            "",
            "Choose Play in viewer.html to replay the saved result. Its exact source is in submission/index.html.txt. Keep the submission and the viewer away from models during fresh trials.",
          ]
        : []),
      "",
      "manifest.json records SHA-256 digests of the prompt, input and pinned Three.js runtime. The prompt already includes the shared rules. Generation is stochastic.",
      "",
      "https://github.com/dmoliveira/renderfolio/blob/main/docs/reproducing.md",
    ].join("\n") + "\n",
  );
  const blob = new Blob(
    [
      new Uint8Array(
        zipSync(
          Object.fromEntries(
            Object.entries(files).sort(([a], [b]) =>
              a < b ? -1 : a > b ? 1 : 0,
            ),
          ),
          { level: 6, mtime: new Date(2026, 0, 1) },
        ),
      ),
    ],
    { type: "application/zip" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download =
    "renderfolio-" + (run ? run.id.replaceAll("/", "-") : prompt.id) + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

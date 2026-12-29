// Load only local, published submissions with matching source and input hashes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { families } from "../src/types.ts";
import { sourceText } from "../src/source.js";

const read = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
const sha = (content) => createHash("sha256").update(content).digest("hex");
export const engine = fs.readFileSync("public/three.js", "utf8");
const expectedEngine = read("prompts/engine.json").files["three.js"];
assert.equal(
  sha(engine),
  expectedEngine,
  "Use the pinned runtime from node scripts/vendor.mjs",
);
const catalog = read("public/catalog.json");
export function replayInputs(requested) {
  assert(
    requested.length,
    "Supply a prompt ID or run ID, e.g. 259 or 259/sol/01",
  );
  const runs = new Map();
  function order(run) {
    const index = families.indexOf(run.id.split("/")[1]);
    return index < 0 ? families.length : index;
  }
  for (const selector of requested) {
    assert(
      /^\d{3}(?:\/[a-z0-9-]+\/\d{2})?$/.test(selector),
      "Invalid run selector",
    );
    const task = catalog.prompts.find((p) => p.id === selector.slice(0, 3));
    assert(task, "Unknown prompt");
    const selected = catalog.runs.filter(
      (r) =>
        (selector === r.id || (selector === r.prompt && r.iteration === 1)) &&
        !r.missing &&
        !r.test?.errors,
    );
    assert(selected.length, "No published results for " + selector);
    for (const run of selected.sort((a, b) => order(a) - order(b))) {
      assert(
        /^\d{3}\/[a-z0-9-]+\/\d{2}$/.test(run.id) &&
          run.id.startsWith(task.id + "/"),
      );
      const base = "public/runs/" + run.id + "/";
      const meta = read(base + "metadata.json");
      let input;
      if (task.asset) {
        assert(
          /^assets\/(?:[0-9]{3}|references)\/[a-z0-9-]+\.(?:png|wav)$/.test(
            task.asset,
          ),
        );
        const bytes = fs.readFileSync("public/" + task.asset);
        assert.equal(sha(bytes), task.assetHash);
        const type = task.asset.endsWith(".wav") ? "audio/wav" : "image/png";
        input = "data:" + type + ";base64," + bytes.toString("base64");
      }
      const source = sourceText(read(base + "source.json"), input);
      for (const item of [run, meta]) {
        assert.equal(item.id, run.id);
        assert.equal(item.sha256, sha(source));
        assert.equal(item.assetHash, task.assetHash);
        assert.equal(item.engineHash, expectedEngine);
        if (item.iteration === 1) assert.equal(item.promptHash, task.hash);
      }
      runs.set(run.id, { run, source, task, input });
    }
  }
  return runs;
}

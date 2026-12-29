import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { replayInputs } from "./replay-inputs.mjs";

test("An explicit repeat uses the longer brief and keeps the original separate", () => {
  const results = replayInputs(["119", "119/luna/02", "119/luna/02"]);
  const original = results.get("119/terra/01");
  const repeat = results.get("119/luna/02");
  assert.equal(original.run.limitSeconds, 300);
  assert.equal(repeat.run.limitSeconds, 600);
  assert.notEqual(original.run.promptHash, repeat.run.promptHash);
  assert.equal(original.task, repeat.task);
  assert.equal(
    [...results.keys()].filter((id) => id.endsWith("/02")).length,
    1,
  );
});

test("A submitted input is restored from the pinned local file", () => {
  const result = replayInputs(["015/luna/01"]).get("015/luna/01");
  assert.match(result.input, /^data:image\/png;base64,/);
  assert.equal(result.run.assetHash, result.task.assetHash);
});

test("Reject mismatched repeat instructions without modifying the archive", (t) => {
  const read = fs.readFileSync;
  t.mock.method(fs, "readFileSync", (filename, ...args) => {
    const bytes = read(filename, ...args);
    return filename === "prompts/benchmark-10m.md"
      ? bytes.replace("ten minutes", "five minutes")
      : bytes;
  });
  assert.throws(() => replayInputs(["119/luna/02"]), { code: "ERR_ASSERTION" });
});

test("A different metadata iteration cannot stand in for the selected run", (t) => {
  const read = fs.readFileSync;
  t.mock.method(fs, "readFileSync", (filename, ...args) => {
    const bytes = read(filename, ...args);
    return filename === "public/runs/119/luna/02/metadata.json"
      ? JSON.stringify({ ...JSON.parse(bytes), iteration: 1 })
      : bytes;
  });
  assert.throws(() => replayInputs(["119/luna/02"]), { code: "ERR_ASSERTION" });
});

test("Reject unknown IDs and path segments", () => {
  for (const id of [
    "119/../../01",
    "119/luna",
    "119/luna/01/extra",
    "999",
    "119/toString/01",
  ])
    assert.throws(() => replayInputs([id]), { code: "ERR_ASSERTION" });
});

test("Reject changes in model, effort or budget on a verified image result", (t) => {
  const read = fs.readFileSync;
  let mismatch;
  t.mock.method(fs, "readFileSync", (filename, ...args) => {
    const bytes = read(filename, ...args);
    return filename === "public/runs/328/luna/01/metadata.json"
      ? JSON.stringify({ ...JSON.parse(bytes), ...mismatch })
      : bytes;
  });
  for (mismatch of [
    { model: "other" },
    { effort: "low" },
    { limitSeconds: 600 },
  ]) {
    assert.throws(() => replayInputs(["328/luna/01"]), {
      code: "ERR_ASSERTION",
    });
  }
  mismatch = {};
  assert.equal(replayInputs(["328/luna/01"]).size, 1);
});

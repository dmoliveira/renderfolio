import { promptDirectory } from "./prompt-index.mjs";
import { sourceText } from "../src/source.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const read = (f) => fs.readFileSync(f, "utf8");
const { prompts, runs, reports } = JSON.parse(read("public/catalog.json"));
for (const [key, file] of Object.entries(reports)) {
  assert.match(key, /^\d{3}\/[1-9]\d*$/);
  assert.match(file, /^[a-z0-9-]+-\d{4}-\d{2}-\d{2}\.md$/);
  const [prompt, iteration] = key.split("/");
  assert(
    runs.some((r) => r.prompt === prompt && r.iteration === Number(iteration)),
    key,
  );
  assert(
    read("docs/" + file).includes(
      "?prompt=" + prompt + "&iteration=Run%20" + iteration,
    ),
    key,
  );
}
const ids = new Set();
const tasks = JSON.parse(read("prompts/index.json"));
assert.equal(
  read("prompts/README.md"),
  promptDirectory(tasks),
  "Refresh the prompt directory with node scripts/prompt-index.mjs",
);
const byID = new Map(prompts.map((p) => [p.id, p]));
const ideas = tasks.flatMap((p) => (p.idea ? [p.idea] : []));
assert.equal(new Set(ideas).size, ideas.length, "Duplicate idea code");
assert.equal(
  new Set(tasks.map((p) => p.name)).size,
  tasks.length,
  "Duplicate prompt name",
);
const engine = JSON.parse(read("prompts/engine.json"));
for (const [file, digest] of Object.entries(engine.files)) {
  if (file === "three.js" && !fs.existsSync("public/three.js")) continue; // CI bundles it during prebuild.
  assert.equal(hash(fs.readFileSync("public/" + file)), digest, file);
}
const registry = new Set(
  [...read("docs/challenge-ideas.md").matchAll(/^- \*\*(\d+-\d+)\*\*/gm)].map(
    (m) => m[1],
  ),
);
assert.equal(registry.size, 770);
assert.deepEqual(
  new Set(ideas.filter((s) => /^\d+-\d+$/.test(s))),
  registry,
  "Ideas must remain traceable",
);
const progress = JSON.parse(read("public/progress.json"));
assert.equal(new Set(tasks.map((t) => t.id)).size, tasks.length);
assert.equal(prompts.length, tasks.length);
for (const [i, p] of prompts.entries()) {
  const { text, hash: digest, game, ...task } = p;
  assert.deepEqual(
    task,
    Object.fromEntries(
      Object.entries(tasks[i]).filter(([key]) => key !== "game"),
    ),
  );
  assert.ok(task.class && task.subclass);
  assert.equal(game, tasks[i].game ?? task.class === "Games");
  assert.ok(task.collection && task.name && !p.text.includes("@forest"));
  if (task.panel) {
    assert.ok(
      task.asset &&
        task.panel[0] >= 1 &&
        task.panel[0] <= 3 &&
        task.panel[1] >= 1 &&
        task.panel[1] <= 4,
    );
    assert(
      p.text
        .toLowerCase()
        .includes("row " + task.panel[0] + ", column " + task.panel[1]),
    );
  }
  if (task.asset) {
    assert(
      p.text.includes(task.asset.split("/").pop()),
      "Missing input reference " + task.id,
    );
    assert.match(
      task.asset,
      /^assets\/(?:\d{3}\/(?:forest\.png|input\.(?:png|wav))|references\/sheet-[1-4]\.png)$/,
    );
    assert.equal(hash(fs.readFileSync("public/" + task.asset)), task.assetHash);
  }
  assert.ok(
    ["common", "game", "art", "sprites", "grand", "benchmark"].includes(
      task.rules,
    ),
  );
  assert.match(p.id, /^\d{3}$/);
  assert.equal(
    p.text,
    read("prompts/" + p.id + ".md") + "\n" + read("prompts/" + p.rules + ".md"),
  );
  assert.equal(p.hash, hash(p.text));
}
for (const r of runs) {
  assert(!ids.has(r.id));
  ids.add(r.id);
  assert.match(r.id, /^\d{3}\/[a-z0-9-]+\/\d+$/);
  assert.equal(r.prompt, r.id.split("/")[0]);
  if (r.protocol === "benchmark-10m-v1") {
    const task = byID.get(r.prompt);
    assert(r.iteration >= 2 && task.rules === "benchmark", r.id);
    const prompt =
      read("prompts/" + r.prompt + ".md") +
      "\n" +
      read("prompts/benchmark-10m.md");
    assert.equal(r.promptText, prompt, r.id);
    assert.equal(r.promptHash, hash(prompt), r.id);
  } else {
    assert.equal(r.promptHash, byID.get(r.prompt).hash);
  }
  assert.equal(r.assetHash, byID.get(r.prompt).assetHash);
  const path = "public/runs/" + r.id + "/";
  assert.deepEqual(JSON.parse(read(path + "metadata.json")), r);
  if (r.agent === "Codex" && /^gpt-/.test(r.model))
    assert.equal(r.engineHash, engine.files["three.js"], r.id);
  if (r.agentVersion)
    assert.match(r.agentVersion, /^\d+\.\d+\.\d+(?:[-.][a-zA-Z0-9]+)*$/);
  if (r.inputMode) assert.ok(r.assetHash);
  if (r.wallSeconds !== undefined)
    assert(Number.isFinite(r.wallSeconds) && r.wallSeconds >= 0, r.id);
  if (r.wallSecondsEstimated !== undefined) {
    assert.equal(typeof r.wallSecondsEstimated, "boolean", r.id);
    assert(r.wallSeconds !== undefined, r.id);
  }
  if (r.wallClockAdjusted !== undefined)
    assert.equal(typeof r.wallClockAdjusted, "boolean", r.id);
  if (r.hostLoad1Max !== undefined) {
    assert(Number.isFinite(r.hostLoad1Max) && r.hostLoad1Max >= 0, r.id);
    if (r.hostLoad1 != null) assert(r.hostLoad1Max >= r.hostLoad1, r.id);
    if (r.hostCores && r.hostLoad1Max > 3 * r.hostCores)
      assert.equal(r.timingComparable, false, r.id);
  }
  if (r.turnAcceptedSeconds !== undefined) {
    assert.equal(r.capture, "Codex CLI stream", r.id);
    assert(Number.isFinite(r.turnAcceptedSeconds), r.id);
    assert(
      r.turnAcceptedSeconds >= 0 && r.turnAcceptedSeconds <= r.seconds,
      r.id,
    );
  }
  if (r.firstUsageSeconds !== undefined || r.lastUsageSeconds !== undefined) {
    assert(Number.isFinite(r.firstUsageSeconds), r.id);
    assert(Number.isFinite(r.lastUsageSeconds), r.id);
    assert(r.turnAcceptedSeconds <= r.firstUsageSeconds, r.id);
    assert(
      r.firstUsageSeconds <= r.lastUsageSeconds &&
        r.lastUsageSeconds <= r.seconds,
      r.id,
    );
  }
  if (r.timingComparable !== undefined)
    assert.equal(typeof r.timingComparable, "boolean", r.id);
  if (r.timingNote !== undefined)
    assert(typeof r.timingNote === "string" && r.timingNote.trim(), r.id);
  if (r.timingComparable === false) assert(r.timingNote, r.id);
  if (r.test?.performanceReliable !== undefined)
    assert.equal(typeof r.test.performanceReliable, "boolean", r.id);
  if (r.test?.captureMode !== undefined)
    assert.equal(typeof r.test.captureMode, "string", r.id);
  if (r.test?.checks !== undefined) {
    assert(Array.isArray(r.test.checks), r.id);
    const checkNames = new Set();
    for (const check of r.test.checks) {
      assert.equal(typeof check.name, "string", r.id);
      assert(check.name.trim() && !checkNames.has(check.name), r.id);
      checkNames.add(check.name);
      assert(["passed", "failed", "inconclusive"].includes(check.status), r.id);
      if (check.startup) {
        const { attempts, failures, errorHashes } = check.startup;
        assert(Number.isInteger(attempts) && attempts > 0, r.id);
        assert(
          Number.isInteger(failures) && failures >= 0 && failures <= attempts,
          r.id,
        );
        assert.equal(check.status, failures ? "failed" : "passed", r.id);
        assert(
          Array.isArray(errorHashes) &&
            errorHashes.every(
              (hash) => typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash),
            ),
          r.id,
        );
        assert.equal(errorHashes.length > 0, failures > 0, r.id);
      }
      if (check.testedAt !== undefined) {
        assert.equal(typeof check.testedAt, "string", r.id);
        assert(Number.isFinite(Date.parse(check.testedAt)), r.id);
      }
    }
  }
  if (r.test?.audio) {
    assert.equal(typeof r.test.audio.checked, "boolean", r.id);
    assert.equal(typeof r.test.audio.stopChecked, "boolean", r.id);
    assert(!r.test.audio.stopChecked || r.test.audio.checked, r.id);
    if (r.test.audio.testedAt)
      assert(Number.isFinite(Date.parse(r.test.audio.testedAt)), r.id);
  }
  if (r.estimate) {
    const rates = JSON.parse(read("public/prices-" + r.estimate + ".json"))
      .rates[r.model];
    const full = r.agent === "Antigravity" ? r.input : r.input - r.cached;
    const estimate =
      (rates[0] * full + rates[1] * r.cached + rates[2] * r.output) / 1e6;
    assert(full >= 0 && Math.abs(estimate - r.cost) < 1e-7, r.id + " estimate");
  }
  if (r.prompt >= "016") {
    assert(!r.missing && !r.test?.errors && !r.test?.firstError, r.id);
    assert.equal(r.effort, "xhigh");
    assert.equal(
      r.limitSeconds,
      r.protocol === "benchmark-10m-v1" || byID.get(r.prompt).rules === "grand"
        ? 600
        : 300,
    );
  }
  if (r.missing) {
    assert(r.interruption && r.bytes === 0);
    continue;
  }
  const source = JSON.parse(read(path + "source.json"));
  const html = sourceText(
    source,
    typeof source === "string"
      ? undefined
      : "data:;base64," +
          fs
            .readFileSync("public/" + byID.get(r.prompt).asset)
            .toString("base64"),
  );
  assert.equal(Buffer.byteLength(html), r.bytes, r.id);
  assert.equal(hash(html), r.sha256);
  assert(!/\/Users\/|BEGIN PRIVATE KEY|ghp_[a-zA-Z0-9]{30}/.test(html), path);
  assert(fs.statSync(path + "preview.jpg").size > 500);
  assert(r.model && r.company && r.agent && r.effort && r.seconds > 0);
  for (const key of ["input", "output", "cached", "total", "reasoning", "cost"])
    assert(r[key] === null || (Number.isFinite(r[key]) && r[key] >= 0));
}
assert.equal(
  ids.size,
  [...fs.globSync("public/runs/*/*/*/metadata.json")].length,
);
for (const [num, states] of Object.entries(progress.states)) {
  assert(byID.has(num), num);
  for (const [family, state] of Object.entries(states)) {
    assert(
      progress.models[family] &&
        ["held", "running", "saved", "verified", "queued"].includes(state),
    );
    if (state === "verified")
      assert(ids.has(num + "/" + family + "/01"), num + " " + family);
  }
}
for (const r of runs) {
  const [num, key, iteration] = r.id.split("/");
  if (
    iteration === "01" &&
    progress.models[key] === r.model &&
    !r.missing &&
    !r.test?.errors
  )
    assert.equal(
      progress.states[num]?.[key],
      "verified",
      r.id + " missing from progress snapshot",
    );
}
assert.deepEqual(Object.keys(progress.models), [
  "luna",
  "terra",
  "sol",
  "astra",
]);
const retryOutcomes = new Set([
  "Browser error",
  "Capture failed",
  "Incomplete script",
  "Audio playback failed",
  "No file saved",
  "Low disk space",
  "Obstructed opening view",
  "No change during playback",
  "Service unavailable",
  "Rate limit",
  "Missing input reference",
  "Input mismatch",
  "Validation failed",
]);
for (const [id, prior] of Object.entries(progress.earlierAttempts ?? {})) {
  const run = runs.find((r) => r.id === id);
  assert(run && run.iteration === 1 && !run.missing && !run.test?.errors, id);
  assert.equal(progress.models[id.split("/")[1]], run.model, id);
  assert(Array.isArray(prior) && prior.length > 0, id);
  assert.equal(prior.length + 1, run.attempt, id);
  for (const row of prior) {
    assert.deepEqual(
      Object.keys(row).sort(),
      ["cost", "input", "outcome", "output", "partialUsage", "seconds"],
      id,
    );
    assert(retryOutcomes.has(row.outcome), id);
    assert.equal(typeof row.partialUsage, "boolean", id);
    assert(Number.isFinite(row.seconds) && row.seconds >= 0, id);
    for (const v of [row.input, row.output])
      assert(v === null || (Number.isSafeInteger(v) && v >= 0), id);
    assert(
      row.cost === null || (Number.isFinite(row.cost) && row.cost >= 0),
      id,
    );
  }
}
assert(Number.isFinite(Date.parse(progress.updated)));
if (progress.paused)
  for (const row of Object.values(progress.states))
    assert(
      !Object.values(row).some((s) => s === "running" || s === "saved"),
      "A paused snapshot cannot contain active or unchecked runs",
    );
let retries = 0;
for (const [family, v] of Object.entries(progress.attempts)) {
  const states = Object.values(progress.states).map((row) => row[family]);
  const n = (state) => states.filter((s) => s === state).length;
  for (const [metric, x] of Object.entries(v))
    assert(Number.isFinite(x) && x >= 0, family + " " + metric);
  assert.equal(
    v.finished,
    n("verified") + n("saved") + v.failed,
    family + " finished attempts",
  );
  assert(v.firstPass <= n("verified"));
  assert(v.failed >= n("held") && v.failed <= v.finished);
  assert(v.priced <= v.reported && v.reported <= v.finished);
  assert(v.partial <= v.reported && v.timedOut <= v.finished);
  retries += v.retried;
}
assert(retries <= progress.retries);
if (progress.heldBreakdown) {
  const permitted = new Set([
    "count",
    "timed",
    "seconds",
    "reported",
    "partial",
    "input",
    "output",
    "priced",
    "partialPrices",
    "cost",
  ]);
  const totals = Object.fromEntries(
    Object.keys(progress.models).map((k) => [k, 0]),
  );
  const reasons = new Set([
    "Audio playback failed",
    "Browser error",
    "Capture failed",
    "Incomplete script",
    "No file saved",
    "Low disk space",
    "Obstructed opening view",
    "No change during playback",
    "Service unavailable",
    "Rate limit",
    "Usage limit",
    "Missing input reference",
    "Input mismatch",
    "Validation failed",
  ]);
  for (const [label, byModel] of Object.entries(progress.heldBreakdown)) {
    assert(reasons.has(label), "Unknown public hold reason");
    for (const [key, m] of Object.entries(byModel)) {
      assert(Object.hasOwn(progress.models, key));
      assert.deepEqual(new Set(Object.keys(m)), permitted);
      for (const [field, n] of Object.entries(m)) {
        assert(Number.isFinite(n) && n >= 0);
        if (field !== "seconds" && field !== "cost")
          assert(Number.isSafeInteger(n));
      }
      assert(m.count > 0 && m.timed <= m.count && (m.timed || m.seconds === 0));
      assert(m.reported <= m.count && m.partial <= m.reported);
      assert(m.reported || (m.input === 0 && m.output === 0));
      assert(
        m.priced <= m.count &&
          m.partialPrices <= m.priced &&
          (m.priced || m.cost === 0),
      );
      totals[key] += m.count;
    }
  }
  for (const [key, n] of Object.entries(totals))
    assert.equal(progress.attempts[key].failed, n, key);
}

const sample = progress.firstDelivery;
assert.equal(new Set(sample.prompts).size, sample.prompts.length);
const results = new Map(runs.map((r) => [r.id, r]));
for (const family of Object.keys(progress.models)) {
  const expected = { finished: 0, deadline: 0, held: 0 };
  for (const num of sample.prompts) {
    assert.equal(byID.get(num)?.rules, "benchmark");
    const first = results.get(num + "/" + family + "/01");
    if (!first || first.attempt > 1) {
      expected.held++;
      continue;
    }
    assert.equal(first.limitSeconds, 300);
    assert.equal(first.effort, "xhigh");
    assert.equal(first.test.errors, 0);
    assert.equal(first.engineHash, engine.files["three.js"]);
    if (first.exit === -9) expected.deadline++;
    else {
      assert.equal(first.exit, 0);
      expected.finished++;
    }
  }
  assert.deepEqual(
    sample.outcomes[family],
    expected,
    family + " first attempts",
  );
}
console.log(prompts.length, "prompts,", ids.size, "archived records");

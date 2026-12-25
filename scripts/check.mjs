import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const read = (f) => fs.readFileSync(f, "utf8");
const { prompts, runs } = JSON.parse(read("public/catalog.json"));
const ids = new Set();
const tasks = JSON.parse(read("prompts/index.json"));
assert.equal(new Set(tasks.map((t) => t.id)).size, tasks.length);
assert.equal(prompts.length, tasks.length);
for (const [i, p] of prompts.entries()) {
  const { text, hash: digest, game, ...task } = p;
  assert.deepEqual(task, tasks[i]);
  assert.ok(task.class && task.subclass);
  assert.equal(game, task.class === "Games");
  if (task.asset) {
    assert.match(task.asset, /^assets\/\d{3}\/forest\.png$/);
    assert.equal(hash(fs.readFileSync("public/" + task.asset)), task.assetHash);
  }
  assert.ok(["common", "game", "art", "sprites"].includes(task.rules));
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
  assert.equal(r.promptHash, prompts.find((p) => p.id === r.prompt).hash);
  assert.equal(r.assetHash, prompts.find((p) => p.id === r.prompt).assetHash);
  const path = "public/runs/" + r.id + "/";
  assert.deepEqual(JSON.parse(read(path + "metadata.json")), r);
  if (r.estimate) {
    const rates = JSON.parse(read("public/prices-" + r.estimate + ".json"))
      .rates[r.model];
    const full = r.agent === "Antigravity" ? r.input : r.input - r.cached;
    const estimate =
      (rates[0] * full + rates[1] * r.cached + rates[2] * r.output) / 1e6;
    assert(full >= 0 && Math.abs(estimate - r.cost) < 1e-7, r.id + " estimate");
  }
  if (r.missing) {
    assert(r.interruption && r.bytes === 0);
    continue;
  }
  const html = JSON.parse(read(path + "source.json"));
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
console.log(prompts.length, "prompts,", ids.size, "verified runs");

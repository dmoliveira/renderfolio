import { build } from "esbuild";
await build({
  stdin: {
    contents:
      "export * from 'three'; export {OrbitControls} from 'three/addons/controls/OrbitControls.js'",
    resolveDir: process.cwd(),
  },
  outfile: "public/three.js",
  globalName: "THREE",
  bundle: true,
  minify: true,
});

const { readFileSync } = await import("node:fs");
const { createHash } = await import("node:crypto");
const engine = JSON.parse(readFileSync("prompts/engine.json", "utf8"));
for (const [file, expected] of Object.entries(engine.files)) {
  const digest = createHash("sha256")
    .update(readFileSync("public/" + file))
    .digest("hex");
  if (digest !== expected) throw Error("Benchmark dependency changed: " + file);
}

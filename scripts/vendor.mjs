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

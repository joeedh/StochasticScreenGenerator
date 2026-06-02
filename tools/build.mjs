// Dual-target esbuild build for StochasticScreenGenerator.
//
//   node tools/build.mjs            -> build both web + cli
//   node tools/build.mjs web        -> build web bundle only
//   node tools/build.mjs cli        -> build cli bundle only
//   node tools/build.mjs serve      -> esbuild dev server for the web app
//
// esbuild resolves `./foo.js` import specifiers to their `./foo.ts` siblings,
// so source import paths stay unchanged through the rename-in-place port.
import * as esbuild from "esbuild";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "all";

// Resolve an entry to its .ts sibling once renamed, falling back to .js so the
// build works during the pre-rename phases of the port.
function entry(relNoExt) {
  const ts = resolve(root, relNoExt + ".ts");
  return existsSync(ts) ? ts : resolve(root, relNoExt + ".js");
}

/** Web bundle: browser entry scripts/app -> dist/app.js (ESM). */
const webConfig = {
  entryPoints: [entry("scripts/app")],
  outfile: resolve(root, "dist/app.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  // The custom Class() system assigns prototype methods by runtime Function.name,
  // so bundling must preserve names even when bindings are renamed across modules.
  keepNames: true,
  sourcemap: true,
  logLevel: "info",
};

/** CLI bundle: node entry nodejs/bluegen -> nodejs/dist/bluegen.js. */
const cliConfig = {
  entryPoints: [entry("nodejs/bluegen")],
  outfile: resolve(root, "nodejs/dist/bluegen.js"),
  bundle: true,
  // cjs so node runs the bundle directly under nodejs/'s CommonJS package scope.
  format: "cjs",
  platform: "node",
  target: ["node22"],
  external: ["pngjs"],
  // see web config: Class() relies on Function.name surviving the bundle.
  keepNames: true,
  banner: { js: "#!/usr/bin/env node" },
  sourcemap: true,
  logLevel: "info",
};

async function buildOne(config) {
  await esbuild.build(config);
}

if (mode === "serve") {
  // No COOP/COEP needed (no SharedArrayBuffer/Workers), so plain serve is fine.
  const ctx = await esbuild.context(webConfig);
  await ctx.watch();
  const { host, port } = await ctx.serve({ servedir: root, port: 8000 });
  console.log(`serving http://${host}:${port}/  (open /index.html)`);
} else {
  const jobs = [];
  if (mode === "all" || mode === "web") jobs.push(buildOne(webConfig));
  if (mode === "all" || mode === "cli") jobs.push(buildOne(cliConfig));
  await Promise.all(jobs);
}

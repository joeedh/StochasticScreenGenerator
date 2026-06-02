// One-shot codemod: AMD/RequireJS `define([...], function(){...})` -> ES modules.
//
//   node tools/amd-to-esm.mjs            # convert all standard scripts/*.js
//   node tools/amd-to-esm.mjs a.js b.js  # convert specific files
//
// Relies on the uniform wrapper and the dominant `var Foo = exports.Foo = ...`
// idiom (a local binding already exists, so we just drop the `exports.Foo =`
// middle, strip remaining `exports.` self-references, and emit `export {...}`).
// Consumers keep working because each dependency is imported as a namespace
// (`import * as util from "./util.js"`), matching the old `util.Class` access.
//
// Irregular files are NOT handled here (converted by hand): delaunay.js (UMD),
// presets.js (object-literal-seeded exports), generators.js (facade),
// smoothedmask.js (stubbed), and everything under sph_progressive_noise_5/.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = join(fileURLToPath(import.meta.url), "..", "..", "scripts");

const EXCLUDE = new Set([
  "require.js",
  "dat.gui.js",
  "delaunay.js",
  "presets.js",
  "generators.js",
  "smoothedmask.js",
  // dead/deferred to Phase 6, or not real AMD modules (commented-out define,
  // invalid source, UMD shim). Handled with smoothedmask later.
  "linear_algebra.js",
  "linearsolve.js",
  "binomial_table.js",
]);

function parseStringList(src) {
  // pull the quoted specifiers out of a `[ "a", "b" ]` literal
  const out = [];
  const re = /["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(src)) !== null) out.push(m[1]);
  return out;
}

function specifierFor(dep) {
  let spec = dep;
  if (!spec.startsWith(".") && !spec.startsWith("/")) spec = "./" + spec;
  if (!spec.endsWith(".js")) spec += ".js";
  return spec;
}

function convert(text, file) {
  // 1. drop the debug global `var _name = undefined;`
  text = text.replace(/^\s*(?:var|let|const)\s+_[A-Za-z0-9_]+\s*=\s*undefined\s*;?\s*\n/, "");

  // 2. locate define([ deps ], function( args ) {  ...  });
  const defIdx = text.indexOf("define(");
  if (defIdx === -1) throw new Error(`${file}: no define() found`);

  // Code before define() (e.g. const.js sets ~150 window.* globals there) ran at
  // module-load time in AMD; preserve it, dropping only debug-global decls.
  let preamble = text
    .slice(0, defIdx)
    .replace(/^[ \t]*(?:var|let|const)\s+_[A-Za-z0-9_]+\s*=\s*undefined\s*;?\s*$/gm, "")
    .trim();
  if (preamble) preamble += "\n\n";

  const openBracket = text.indexOf("[", defIdx);
  const closeBracket = text.indexOf("]", openBracket);
  const deps = parseStringList(text.slice(openBracket + 1, closeBracket));

  const funcIdx = text.indexOf("function", closeBracket);
  const argOpen = text.indexOf("(", funcIdx);
  const argClose = text.indexOf(")", argOpen);
  const args = text
    .slice(argOpen + 1, argClose)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const bodyOpen = text.indexOf("{", argClose);
  // wrapper closes at the final `});` of the file
  const lastClose = text.lastIndexOf("});");
  if (lastClose === -1) throw new Error(`${file}: no closing }); found`);

  let body = text.slice(bodyOpen + 1, lastClose);

  // 3. build imports (namespace imports keep `dep.Member` access intact)
  const imports = deps
    .map((dep, i) => {
      const spec = specifierFor(dep);
      const arg = args[i];
      return arg ? `import * as ${arg} from "${spec}";` : `import "${spec}";`;
    })
    .join("\n");

  // 4. clean body: strict pragma, the exports init, and the trailing return
  body = body.replace(/^\s*['"]use strict['"]\s*;?\s*\n/m, "");
  body = body.replace(
    /^\s*(?:var|let|const)\s+exports\s*=\s*_[A-Za-z0-9_]+\s*=\s*\{\}\s*;?\s*\n/m,
    ""
  );
  body = body.replace(/\n\s*return\s+exports\s*;?\s*$/, "\n");

  // 5. rewrite exports.* references, collecting export names
  const exported = new Set();

  // a) `var Foo = exports.Bar = ...`  ->  `var Foo = ...` (export Bar, aliasing Foo if needed)
  body = body.replace(
    /\b(var|let|const)\s+([A-Za-z0-9_$]+)\s*=\s*exports\.([A-Za-z0-9_$]+)\s*=\s*/g,
    (_all, kw, local, name) => {
      exported.add(local === name ? name : `${local} as ${name}`);
      return `${kw} ${local} = `;
    }
  );

  // b) statement-leading `exports.Foo = ...`  ->  `var Foo = ...`
  body = body.replace(
    /(^|\n)([ \t]*)exports\.([A-Za-z0-9_$]+)\s*=(?!=)/g,
    (_all, pre, indent, name) => {
      exported.add(name);
      return `${pre}${indent}var ${name} =`;
    }
  );

  // c) any remaining `exports.Foo` read  ->  bare `Foo`
  body = body.replace(/exports\.([A-Za-z0-9_$]+)/g, (_all, name) => {
    exported.add(name);
    return name;
  });

  // sanity: a leftover bare `exports` means the module passed the whole object around
  if (/\bexports\b/.test(body)) {
    console.warn(`  ! ${file}: leftover bare 'exports' reference — review by hand`);
  }

  const exportStmt = exported.size ? `\nexport { ${[...exported].join(", ")} };\n` : "\n";

  return `${imports}\n${preamble}${body}${exportStmt}`;
}

const targets =
  process.argv.length > 2
    ? process.argv.slice(2).map((f) => basename(f))
    : readdirSync(scriptsDir).filter((f) => f.endsWith(".js") && !EXCLUDE.has(f));

for (const f of targets) {
  if (EXCLUDE.has(f)) {
    console.log(`skip   ${f} (irregular/vendored — handle by hand)`);
    continue;
  }
  const path = join(scriptsDir, f);
  try {
    const out = convert(readFileSync(path, "utf8"), f);
    writeFileSync(path, out);
    console.log(`ok     ${f}`);
  } catch (e) {
    console.error(`FAIL   ${f}: ${e.message}`);
  }
}

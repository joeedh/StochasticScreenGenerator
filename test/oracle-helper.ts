// Regression-oracle helpers for the JS->TS port.
//
// The blue-noise output is stochastic, but VOIDCLUSTER uses the seeded RNG and
// is byte-for-byte deterministic at a fixed seed/dimen, so we can assert exact
// equality against a baseline captured from the original JS (see test/baselines).
// MITCHELL/DART use unseeded Math.random and must be checked structurally.
//
// BLUEGEN_CLI overrides the CLI invocation (space-separated argv prefix) so the
// same tests run against the original nodejs/bluegen.js now and the bundled
// nodejs/dist/bluegen.js after Phase 5.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const repoRoot = resolve(fileURLToPath(import.meta.url), "..", "..");

function cliArgv(): string[] {
  const override = process.env.BLUEGEN_CLI;
  if (override) return override.split(/\s+/).filter(Boolean);
  // The ESM source can't run directly under nodejs/'s CommonJS scope, so the
  // oracle drives the esbuild CLI bundle (run `pnpm build:cli` first).
  return ["node", join(repoRoot, "nodejs", "dist", "bluegen.js")];
}

export interface RunOpts {
  generator: "VOIDCLUSTER" | "MITCHELL" | "DART" | "SMOOTHMASK";
  dimen: number;
  seed?: number;
}

/** Run the CLI in a throwaway dir and return the generated PNG bytes. */
export function runCli(opts: RunOpts): Buffer {
  const dir = mkdtempSync(join(tmpdir(), "bluegen-"));
  try {
    const out = join(dir, "out.png");
    const [cmd, ...prefix] = cliArgv();
    execFileSync(
      cmd,
      [
        ...prefix,
        "--seed",
        String(opts.seed ?? 0),
        "--dimen",
        String(opts.dimen),
        "--generator",
        opts.generator,
        "--out",
        out,
        "--output_points",
        join(dir, "pts.json"),
        "--gen_csource",
        join(dir, "src.c"),
      ],
      { cwd: dir, stdio: "ignore" }
    );
    return readFileSync(out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function baseline(name: string): Buffer {
  return readFileSync(join(repoRoot, "test", "baselines", name));
}

export interface Decoded {
  width: number;
  height: number;
  /** true if the image contains both near-black and near-white pixels */
  nonBlank: boolean;
}

export function decode(pngBytes: Buffer): Decoded {
  const png = PNG.sync.read(pngBytes);
  let min = 255;
  let max = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const v = png.data[i]; // red channel; masks are grayscale
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { width: png.width, height: png.height, nonBlank: min < 64 && max > 192 };
}

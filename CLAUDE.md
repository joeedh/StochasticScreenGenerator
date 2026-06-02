# StochasticScreenGenerator

Web + CLI tool for generating **blue-noise stochastic screens** used in digital halftoning and stippling. Produces print-quality point distributions via 14 algorithms (Void & Cluster, SPH, Darts, Bayer, etc.).

## Commands

```bash
pnpm build          # bundle web (dist/app.js) + CLI (nodejs/dist/bluegen.js)
pnpm build:web      # web bundle only
pnpm build:cli      # CLI bundle only
pnpm serve          # esbuild dev server on port 8000
pnpm typecheck      # tsgo on both targets (web + CLI)
pnpm test           # Jest (requires node --experimental-vm-modules)
pnpm lint           # ESLint v10 flat config
pnpm format         # Prettier
```

## Architecture

**Entry points:**
- Web: `index.html` → RequireJS → `scripts/app.ts` → bundled to `dist/app.js`
- CLI: `nodejs/bluegen.ts` → `nodejs/dist/bluegen.js`
- Debug: `hexgrid.html`, `sph_progressive_noise_5/main.html`

**Class hierarchy (`scripts/interface.ts`):**
- `MaskGenerator` — abstract base; subclasses override `init()`, `step()`, `cleanup()`
- `Mask` — holds points array, KD-tree, ImageData, grid
- `MaskConfig` — per-generator configuration

**Config system:** `const.ts::registerConfig()` installs 60+ globals (DIMEN, SPH_SPEED, etc.) onto `window`. All are declared in `globals.d.ts`. Per-algorithm configs live in `sm_configs.json`.

**Module system:** Browser uses AMD `define(...)` macros. CLI uses Node.js `require()` with DOM stubs (canvas, window). Custom pre-ES6 `Class()` factory in `typesystem.ts` handles prototypal inheritance — do not convert to native `extends` (breaks the regression oracle).

## TypeScript Migration

**Status: ~95% complete.** Port uses a rename-in-place strategy: source imports keep `.js` specifiers; tsconfig + esbuild resolve `.js` → `.ts` siblings automatically.

**Remaining JS (2 files):**
- `scripts/sph2.js` — legacy SPH variant
- `scripts/whitenoise.js` — white noise reference

**Excluded from typecheck/lint (legacy):**
- `require.js`, `dat.gui.js`, `delaunay.js`, `linearsolve.js`, `derivative_test.js`
- `sph_progressive_noise_5/` — 46-file experimental SPH interface (not in main build)

**Port conventions:**
- Pass 1: derive types from code; do not run tsgo until Pass 2
- `strictPropertyInitialization: false` — classes initialize fields in `reset()`/`init()`, not constructors
- `useDefineForClassFields: false` — ES5 class field semantics (required by `Class()` macro)
- `allowImportingTsExtensions: true` — enables `.ts` imports in IDE while keeping `.js` specifiers in source
- Type `appstate`/`gui`/`ctx` with real types (type-only imports); use `any` only for JSON/config data
- One variable per declaration (`eslint one-var: never`); prefer `const`/`let`, no `var`

## Tests

Oracle regression tests verify byte-exact PNG output against baselines in `test/baselines/`:
- `vc_16.png` — VOIDCLUSTER 16×16, seed=0
- `vc_32.png` — VOIDCLUSTER 32×32, seed=0

The oracle runs the CLI binary, decodes PNG output, and asserts equality. **Never modify baselines without regenerating from a known-good build.** Do not convert `Class(Array, ...)` patterns to native `extends Array` — this changes array enumeration behavior and breaks the oracle.

If a ported file's test fails due to a bad revert, recover the file via the codemod, not `git checkout HEAD`, which may restore the pre-port JS.

## Key Files

| File | Purpose |
|------|---------|
| `scripts/interface.ts` | `MaskGenerator` base class + `Mask`/`MaskConfig` types |
| `scripts/const.ts` | Global config registration |
| `scripts/typesystem.ts` | `Class()` prototypal inheritance factory |
| `scripts/app.ts` | Web app entry, wires UI to generators |
| `globals.d.ts` | Ambient declarations for 60+ window globals |
| `tools/build.mjs` | esbuild bundler with `.js`→`.ts` fallback |
| `nodejs/cli_dom_stubs.ts` | DOM shims for Node.js target |
| `test/oracle.test.ts` | Byte-exact regression oracle |

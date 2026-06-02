# Project Index — StochasticScreenGenerator

**Purpose**: Web-based tool for generating blue noise masks used in digital halftoning and stippling. Provides multiple stochastic screen generation algorithms with a browser GUI and Node.js CLI.

**Author**: Joseph Eagar | **License**: MIT | **Version**: 0.0.8

---

## Entry Points

| Entry Point                         | Usage                                                 |
| ----------------------------------- | ----------------------------------------------------- |
| `index.html`                        | Primary web app — RequireJS loads `scripts/app.js`    |
| `nodejs/bluegen.js`                 | CLI — `bluegen [args]` after `npm install -g bluegen` |
| `hexgrid.html`                      | Hex grid math debug/visualization utility             |
| `sph_progressive_noise_5/main.html` | Experimental extended SPH interface                   |

---

## Directory Structure

```
StochasticScreenGenerator/
├── index.html                  # Web app entry point
├── hexgrid.html / hexgrid_cube.html  # Hex grid utilities
├── hexgrid.reduce              # REDUCE CAS symbolic math for hex grids
├── illustration.blend          # Blender asset
├── docs/
│   └── abbreviations.txt       # Technical abbreviations glossary
├── examples/                   # Sample output PNGs + readme
├── scripts/                    # All browser-side source
│   ├── app.js                  # App controller / entry module
│   ├── generators.js           # Generator registry
│   ├── interface.js            # Base class hierarchy (Mask, MaskGenerator, MaskConfig)
│   ├── const.js                # 60+ global config constants + tone/radius/FFT curves
│   ├── [algorithm files]       # See Algorithms table below
│   ├── [support files]         # See Support table below
│   ├── dat.gui.js / .css       # Third-party GUI library
│   ├── require.js              # AMD module loader (RequireJS)
│   └── sph_progressive_noise_5/  # Experimental sub-project (46 JS files)
│       └── main.html
└── nodejs/
    ├── bluegen.js              # CLI entry point (Node.js)
    ├── cmdparse.js             # CLI argument parser
    ├── package.json            # npm package "bluegen" v0.0.8 (dep: pngjs, requirejs)
    └── build.sh                # Copies scripts/ into nodejs/ for packaging
```

---

## Algorithms (`scripts/`)

| File                   | Class                      | Algorithm                             | Notes                                         |
| ---------------------- | -------------------------- | ------------------------------------- | --------------------------------------------- |
| `darts.js`             | `DartsGenerator`           | Progressive Dart Throwing             | Best quality; hierarchical levels             |
| `darts2.js`            | `Darts2Generator`          | Multi-mask Dart Throwing              | Generates multiple layers simultaneously      |
| `void_cluster.js`      | —                          | Void & Cluster                        | Classic algorithm; optimized for printers     |
| `void_cluster_cmyk.js` | —                          | Void & Cluster (CMYK)                 | Color separation variant                      |
| `blue_voidcluster.js`  | `BlueVCGenerator`          | Blue Void-Cluster                     | Hybrid blue noise + void-cluster              |
| `sph.js`               | —                          | SPH (Smoothed Particle Hydrodynamics) | Fluid dynamics repulsion                      |
| `sph2.js`              | —                          | SPH variant                           | Extended SPH                                  |
| `smoothmask.js`        | —                          | Smoothmask                            | Hierarchical blue noise with offset smoothing |
| `smoothedmask.js`      | —                          | Smoothed Mask                         | Variant with smoothing passes                 |
| `mitchell.js`          | `MitchellGenerator`        | Mitchell Best-Candidate               | Poisson disk sampling + relaxation            |
| `mask_optimize.js`     | `MaskOptGenerator`         | Mask Optimizer                        | Refinement with relaxation/FFT feedback       |
| `sample_removal.js`    | `RemovalGenerator`         | Sample Removal                        | Reference implementation stub                 |
| `TileOpt.js`           | `TileOptGenerator`, `Tile` | Tiling Optimizer                      | Ensures masks tile seamlessly                 |
| `bayer.js`             | —                          | Bayer Matrix                          | Classic ordered dithering patterns            |
| `whitenoise.js`        | —                          | White Noise                           | Random noise (for comparison)                 |

All algorithm classes inherit from `MaskGenerator` in `interface.js`. Registered in `generators.js`.

---

## Core Infrastructure (`scripts/`)

| File               | Key Exports                                          | Purpose                                                          |
| ------------------ | ---------------------------------------------------- | ---------------------------------------------------------------- |
| `app.js`           | `AppState`, `sin_table`                              | App controller; canvas rendering, generator lifecycle, histogram |
| `interface.js`     | `Mask`, `MaskGenerator`, `MaskConfig`                | Abstract base classes for all algorithms                         |
| `generators.js`    | `generators[]`                                       | Registry/factory for all generator types                         |
| `const.js`         | Config constants, `get_searchoff()`, `EditableCurve` | Global params (DIMEN, SPH_SPEED, HIEARCHIAL_LEVELS, etc.)        |
| `ui.js`            | `Curve`, `CurveTypeData`, `Histogram`                | Editable B-spline/Gaussian curves; GUI parameter controls        |
| `presets.js`       | Curve presets                                        | RADIUS_CURVE, TONE_CURVE, GREEN_VOIDCLUSTER_CURVE, FFT_CURVE     |
| `sph_presets.js`   | SPH presets                                          | Algorithm-specific preset curves                                 |
| `sm_configs.json`  | Config objects                                       | Smoothmask configuration data                                    |
| `indexdb_store.js` | `IndexDBStore`                                       | Browser IndexedDB persistence for generated masks                |
| `histogram.js`     | `Histogram`                                          | Point density distribution tracking                              |
| `report.js`        | `report()`                                           | Progress logging to the UI                                       |

---

## Data Structures & Math (`scripts/`)

| File                 | Key Exports                            | Purpose                                                     |
| -------------------- | -------------------------------------- | ----------------------------------------------------------- |
| `kdtree.js`          | `KDTree`                               | Spatial index for nearest-neighbor search                   |
| `heapqueue.js`       | `HeapQueue`                            | Priority queue (min/max heap)                               |
| `delaunay.js`        | `Delaunay`                             | Delaunay triangulation / convex hull                        |
| `fft.js`             | FFT functions                          | Fast Fourier Transform for blue noise spectrum analysis     |
| `fft.reduce`         | —                                      | REDUCE CAS symbolic FFT formulation                         |
| `linear_algebra.js`  | Matrix solvers                         | Gaussian elimination, Cholesky decomposition                |
| `linearsolve.js`     | Solver functions                       | Quadratic programming (QP) constraint solver                |
| `vectormath.js`      | `Vector2/3/4`, `Matrix4`, `Quaternion` | Codegen-optimized 2D/3D/4D math                             |
| `binomial_table.js`  | Lookup table                           | Precomputed binomial coefficients                           |
| `cz.js`              | Bit-packing utils                      | 5-bit to 8-bit conversion, bit packing                      |
| `util.js`            | `RandomArray`, `cachering`, `Class`    | Object pooling, caching rings, timing, pseudo-random arrays |
| `typesystem.js`      | `Class`, `StaticMethod`                | Pre-ES6 class system (prototypal inheritance macro)         |
| `polyfill.js`        | Array shims                            | Compatibility: Array.from, Symbol, etc.                     |
| `derivative_test.js` | Test utils                             | Numerical derivative verification                           |

---

## CLI (`nodejs/`)

| File           | Purpose                                                                                 |
| -------------- | --------------------------------------------------------------------------------------- |
| `bluegen.js`   | Entry: `#!/usr/bin/env node`; generates masks as PNGs via pngjs; stubs browser DOM APIs |
| `cmdparse.js`  | `CommandArg` class; handles INT/FLOAT/STRING/PATH/BOOL/ENUM argument types              |
| `package.json` | Package: "bluegen" v0.0.8; deps: pngjs ^3.4.0, requirejs ^2.3.6                         |
| `build.sh`     | Copies `scripts/` → `nodejs/scripts/` and `nodejs/package/`                             |

---

## Module System

- **Browser**: AMD (RequireJS `define()`) — all `scripts/*.js` files use `define([...], function(...) {})`
- **CLI**: Node.js `require()` — `bluegen.js` sets up stubs then requires core modules
- **Class system**: Custom `Class` macro in `typesystem.js` (pre-ES6 prototypal inheritance)

---

## Generation Flow

1. User picks algorithm → `AppState` instantiates the `Generator` class
2. `Generator.init()` → resets canvas, KD-tree, point buffer
3. Each `step()` call:
   - Places/relaxes points per algorithm rules
   - Rebuilds KD-tree spatial index
   - Renders preview to HTML5 Canvas
   - Updates histogram
4. Optional FFT validation → analyzes frequency power spectrum
5. Export → IndexedDB (browser) or PNG file (CLI)

---

## Key Constants (in `const.js`)

`DIMEN` (mask size), `SPH_SPEED`, `HIEARCHIAL_LEVELS`, tone curve, radius curve, FFT curve — all adjustable via the GUI or CLI flags.

---

## Stats

| Metric                 | Value           |
| ---------------------- | --------------- |
| Total files (non-.git) | 104             |
| JavaScript files       | 80              |
| HTML files             | 4               |
| Total JS source        | ~1.97 MB        |
| Example images         | 10 PNG (~40 MB) |

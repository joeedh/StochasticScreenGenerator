// Ambient globals for the StochasticScreenGenerator port.
//
// The legacy code reads a large set of config values as *bare* globals (e.g.
// `DIMEN`, `PTOT`, `DRAW_MASK`). They are installed on `window` at load time by
// const.ts's `registerConfig` (`window[k] = v`) and by the per-algorithm config
// objects. `declare global { var X }` types both the bare reference and the
// `window.X` / member access. This file also declares the polyfill.ts prototype
// monkeypatches and the CLI-injected globals.

export {};

// A config curve slot — holds an EditableCurve, a raw curve-JSON preset, or is
// unset. Genuinely polymorphic config state; tightened where it actually flows
// into the Curve API during Pass 2.
type CurveSlot = any;

declare global {
  // ---- point-record strides (const.ts PointRecord) ----
  var PX: number;
  var PY: number;
  var PR: number;
  var PGEN: number;
  var PDX: number;
  var PDY: number;
  var PR2: number;
  var PD: number;
  var PIX: number;
  var PIY: number;
  var PCLR: number;
  var PFLAG: number;
  var POLDX: number;
  var POLDY: number;
  var POFFX: number;
  var POFFY: number;
  var POX: number;
  var POY: number;
  var POGEN: number;
  var PMASK: number;
  var PTOT: number;
  // installed by smoothedmask.ts for sph5 compatibility (= POX / POY)
  var PSTARTX: number;
  var PSTARTY: number;
  // config global read bare by smoothedmask
  var RANGE: number;

  // ---- core config (const.ts) ----
  var DIMEN: number;
  var MODE: number;
  var MODES: Record<string, number>;
  var SMALL_MASK: boolean;
  var XLARGE_MASK: boolean;
  var LARGE_MASK_NONZERO_OFFSET: number;
  var STEPS: number;
  var QUALITY_STEPS: number;
  var SCALE: number;
  var PANX: number;
  var PANY: number;
  var TILABLE: boolean;
  var LIMIT_DISTANCE: boolean;
  var DISTANCE_LIMIT: number;
  var HIEARCHIAL_SCALE: number;
  var HIEARCHIAL_LEVELS: number;
  var USE_MERSENNE: boolean;
  var DRAW_RESTRICT_LEVEL: number;
  var DRAW_TILED: boolean;
  var DISPLAY_TILED: boolean;
  var DRAW_OFFS: boolean;
  var DRAW_HISTOGRAM: boolean;
  var DRAW_KDTREE: boolean;
  var DRAW_MASK: boolean;
  var DRAW_COLOR: boolean;
  var DRAW_COLORS: boolean;
  var DRAW_GEN: boolean;
  var DRAW_RADII: boolean;
  var DRAW_CELLS: boolean;
  var DRAW_GRID: boolean;
  var DRAW_RMUL: number;
  var DRAW_ALL_MASKS: boolean;
  var SCAN_MODE: boolean;
  var NO_COLOR: boolean;
  var ALLOW_OVERDRAW: boolean;
  var ALIGN_GRID: boolean;
  var ANTIALIAS: boolean;
  var CURRENT_MASK: number;
  var TOTMASKS: number;
  var TOTMASK: number;
  var DEV_MODE: boolean;
  var APP_VERSION: number;
  var RELAX_SPEED: number;
  var MAX_REPORT_LINES: number;
  var TEST_CLUSTER: boolean;

  // mask generation flags
  var GEN_MASK: boolean;
  var GEN_CMYK_MASK: boolean;
  var CMYK: number[][];
  var USE_TONE_CURVE: boolean;
  var FFT_TARGETING: boolean;

  // curve config slots
  var SPH_CURVE: CurveSlot;
  var TONE_CURVE: CurveSlot;
  var RADIUS_CURVE: CurveSlot;
  var VOIDCLUSTER_CURVE: CurveSlot;
  var FFT_CURVE: CurveSlot;
  var GREEN_VOIDCLUSTER_CURVE: CurveSlot;

  // SPH params
  var SPH_SPEED: number;
  var SPH_EXP: number;
  var SPH_MUL: number;
  var SPH_FILTERWID: number;

  // per-algorithm tuning params (registered onto window by each generator's
  // config object — overwhelmingly numeric)
  var VC_HIEARCHIAL_SCALE: number;
  var VC_FILTERWID: number;
  var VOID_BAYER_MODE: boolean;
  var VOID_HEX_MODE: boolean;
  var SEARCHRAD: number;
  var SEARCHRAD2: number;
  var SEED: number;
  var MASKOPT_FILTERWID: number;
  var MASKOPT_GENSTART: number;
  var MASKOPT_PATT_SIZE: number;
  var MASKOPT_REPEAT: number;
  var MASKOPT_SPEED: number;
  var MASKOPT_TONECURVE: CurveSlot;
  var MAX_CELL_DEPTH: number;
  var DART_MAX_SPACING: number;
  var DART_MITCHELL_MODE: number;
  var DART_PUSH_SPACING: number;
  var MITCHELL_BRIGHTNESS: number;
  var MITCHELL_RADMUL: number;
  var BLUEVC_BRIGHTNESS: number;
  var BLUEVC_DRAW_RADII: boolean;
  var TRIES_STEPS_MUL: number;
  var minfac: number;
  var maxfac: number;
  var GENSTART: number;
  var TONE_IN_SOLVER: boolean;
  var PREPOWER: number;
  var USE_MASK: boolean;

  // ---- runtime globals ----
  var _appstate: any;
  var _util: any;
  var _fft_timer: number | undefined;
  // _search_offs[radius] = variant-set; each variant is a list of [x,y] offsets.
  var _search_offs: number[][][][];
  var _poffs: number[][];
  var sin_table: { sin(s: number): number; cos(s: number): number; test(): void };
  var redraw_all: () => void;
  var HEADLESS_APP: boolean;
  var gen_soff_variants: (soff: number[][]) => number[][][];
  var tm: number;
  // headless escape hatch used by some debugging paths
  var _idontexist: { idontexist: number };

  // ---- polyfill.ts prototype monkeypatches ----
  interface Math {
    _random(): number;
    fract(f: number): number;
    tent(f: number): number;
    // NOTE: not a real property (lowercase) — legacy code reads Math.pi which is
    // undefined at runtime; typed here as number so existing call sites typecheck
    // without altering behavior.
    pi: number;
  }

  interface Array<T> {
    set(array: ArrayLike<number>, src?: number, dst?: number, count?: number): void;
    reject(func: (item: T) => boolean): T[];
    clone(): T[];
    pop_i(i: number): T;
    remove(item: T, no_error?: boolean): void;
  }

  interface String {
    contains(substr: string): boolean;
  }

  interface Window {
    [key: string]: any;
  }

  // Symbol.keystr (polyfill.ts) — used as a computed key for the set/hashtable
  // collections and the Class identity system.
  interface SymbolConstructor {
    keystr: symbol;
  }
}

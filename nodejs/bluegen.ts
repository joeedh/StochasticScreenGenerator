// CLI entry. cli_dom_stubs MUST be imported first (it installs window/document/
// ImageData/HEADLESS_APP that the shared scripts/* modules read at import time).
import "./cli_dom_stubs.js";

import * as cparse from "./cmdparse.js";
import fs from "node:fs";
import pngjs from "pngjs";

import * as util from "../scripts/util.js";
import * as iface from "../scripts/interface.js";
import * as ui from "../scripts/ui.js";
import * as generatorsMod from "../scripts/generators.js";
import * as app from "../scripts/app.js";

const generators = generatorsMod.generators;

// _appstate is the headless stub installed by cli_dom_stubs; treat it loosely.
const appstate = _appstate as any;

function writePNG(image: ImageData, path: string): void {
  const PNG = pngjs.PNG;

  const newfile = new PNG({ width: image.width, height: image.height });

  const d1 = newfile.data;
  const d2 = image.data;
  for (let i = 0; i < d1.length; i++) {
    d1[i] = d2[i];
  }

  newfile
    .pack()
    .pipe(fs.createWriteStream(path))
    .on("finish", function () {
      console.log(`wrote ${path}`);
    });
}

function makeOptions(): cparse.CommandParse {
  const options = new cparse.CommandParse("node bluegen.js");

  options.enum(
    "generator",
    {
      SMOOTHMASK: 0,
      DART: 1,
      VOIDCLUSTER: 2,
      MITCHELL: 4,
    },
    "VOIDCLUSTER",
    "Mask Generator"
  );

  options.command("help", undefined, "Print this help").callback(() => {
    console.log(options.printHelp());
    process.exit(0);
  });

  options.path("out", "mask${dimen}.png", "Output path");

  options.path("output_points", "mask${dimen}.json", "Output point file");

  options.path("gen_csource", "masksrc.c", "Generate C source code").callback((_path) => {});

  options.int("relax", 0, "relax steps");

  options.bool("large_mask", false, "Generate larger mask with black space around mask pixels");
  options.int("dimen", 32, "Dimension of generated mask");
  options.float("filterwid", 0.75, "Void-cluster/SPH/etc filter kernel width");

  options.path("config", undefined, "use config json").notInJSON();
  options.int("seed", 0, "random seed");

  options
    .path("make_config", "config.json", "Generate default config file")
    .callback(() => {
      console.log(options.printConfig());

      const json = options.makeJSON();
      const path = options.config.make_config;

      console.log("writing default configuration to", path);
      fs.writeFileSync(path, json);

      process.exit(0);
    })
    .notInJSON()
    .notInCfgList();

  return options;
}

function makeGuassianCurve(setting_id: string): ui.Curve {
  const curve = new ui.Curve(setting_id);
  curve.switchGenerator(ui.CurveTypes.GUASSIAN);
  return curve;
}

function genMaskConfig(options: cparse.CommandParse): iface.MaskConfig {
  const config = options.config;
  const cf = new iface.MaskConfig();

  cf.SEED = options.config.seed;
  cf.USE_TONE_CURVE = false;
  // CMYK is unused for the single-mask CLI generators (GEN_CMYK_MASK stays
  // false); the legacy code stored `false` here, preserved via cast.
  cf.CMYK = false as unknown as number[][];
  cf.GEN_MASK = true;
  cf.FFT_TARGETING = false;
  cf.SPH_CURVE = makeGuassianCurve("SPH_CURVE");
  cf.TILABLE = true;
  cf.VC_FILTERWID = config.filterwid;
  cf.VOIDCLUSTER_CURVE = makeGuassianCurve("VOIDCLUSTER_CURVE");
  cf.SEARCHRAD = cf.SEARCHRAD2 = config.filterwid;
  cf.DIMEN = config.dimen;
  cf.SMALL_MASK = !config.large_mask;
  cf.LARGE_MASK_NONZERO_OFFSET = 0;
  cf.VC_HIEARCHIAL_SCALE = 7.6;

  return cf;
}

function generate(options: cparse.CommandParse, mconfig: iface.MaskConfig): void {
  const start_time = util.time_ms();

  const GenCls = generators[options.config.generator];
  const gen = new GenCls(appstate, true);

  const dimen = mconfig.DIMEN;

  appstate.generator = gen;
  appstate.mask = new ImageData(dimen, dimen);
  appstate._no_reports = true;

  gen.set_config(mconfig);
  gen.reset(dimen, appstate, appstate.mask, generators);

  let last_time = util.time_ms();

  while (!gen.done()) {
    gen.step(1);

    if (util.time_ms() - last_time > 275) {
      console.log(
        "points:",
        gen.points.length / PTOT,
        (util.time_ms() - start_time).toFixed(2) + "ms"
      );
      last_time = util.time_ms();
    }
  }

  for (let i = 0; i < options.config.relax; i++) {
    gen.relax();
    console.log(`relax step ${i + 1} of ${options.config.relax}`);
  }

  appstate._no_reports = false;

  if (options.config.gen_csource) {
    const path = options.config.gen_csource;
    const data = (app.AppState.prototype as any).gen_cmatrix.call(appstate);
    fs.writeFileSync(path, data);
    console.log(`wrote ${path}`);
  }

  if (options.config.output_points) {
    const path = options.config.output_points;
    const points = appstate.generator.points;
    const outpoints = [];

    for (let pi = 0; pi < points.length; pi += PTOT) {
      const x = points[pi];
      const y = points[pi + 1];
      const r = points[pi + PR];

      outpoints.push({
        x: x,
        y: y,
        r: r,
      });
    }

    const buf = JSON.stringify({
      points: outpoints,
    });

    fs.writeFileSync(path, buf);
    console.log(`wrote ${path}`);
  }

  gen.raster();
  writePNG(appstate.mask, options.config.out);
}

const options = makeOptions();

options.parseCmdLine(process.argv.slice(2, process.argv.length));
if (options.config.config) {
  let json = fs.readFileSync(options.config.config, "utf8");
  json = JSON.parse(json);
  options.loadJSON(json);
}
console.log(options.printConfig());

const mconfig = genMaskConfig(options);

generate(options, mconfig);

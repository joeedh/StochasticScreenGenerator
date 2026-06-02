import * as util from "./util.js";
import * as cconst from "./const.js";
import * as sinterface from "./interface.js";
var Class = util.Class;
var MaskGenerator = sinterface.MaskGenerator;

class RemovalGenerator extends MaskGenerator {
  constructor(appstate?: any) {
    super(appstate);
  }

  step(custom_steps?: number) {}

  reset(appstate?: any) {
    super.reset(...arguments);
  }

  draw(g: CanvasRenderingContext2D) {
    super.draw(g);
  }

  //optional
  next_level() {}

  regen_spatial() {
    super.regen_spatial();
  }
}
util.registerClass(RemovalGenerator);

export { RemovalGenerator };

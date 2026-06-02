import * as util from "./util.js";
import * as cconst from "./const.js";
import * as sinterface from "./interface.js";
var Class = util.Class;
var MaskGenerator = sinterface.MaskGenerator;

class RemovalGenerator extends MaskGenerator {
  constructor(appstate) {
    super(appstate);
  }

  step(custom_steps) {}

  reset(appstate) {
    super.reset(...arguments);
  }

  draw(g) {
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

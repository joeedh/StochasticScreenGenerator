// TEMPORARY STUB for the TS port.
//
// The real SmoothedMaskGenerator depends on the scripts/sph_progressive_noise_5
// subproject, which is ported in Phase 6. Until then we register an order-0
// placeholder so the generators[] index mapping stays stable (SMOOTHMASK=0 keeps
// VOIDCLUSTER at index 2, which the CLI enum and the regression oracle rely on).
// The placeholder throws if actually used.
import * as sinterface from "./interface.js";

class SmoothedMaskGenerator extends sinterface.MaskGenerator {
  reset() {
    throw new Error(
      "SMOOTHMASK is temporarily disabled during the TypeScript port (restored in Phase 6)."
    );
  }
}

const config = {};
sinterface.MaskGenerator.register(config, SmoothedMaskGenerator, "SMOOTHMASK", 0);

export { SmoothedMaskGenerator };

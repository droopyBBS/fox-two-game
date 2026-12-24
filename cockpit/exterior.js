// The outside of the jet at 1:1 size. Measured from the public-domain three-view drawing
// "General Dynamics F-16 Fighting Falcon 3-view line drawing" on Wikimedia Commons.
// The pilot's eye is the origin: z is metres behind it (negative is ahead), y is above it.
import { buildBody } from './exterior-body.js';
import { buildWings } from './exterior-wings.js';
import { buildTail } from './exterior-tail.js';
import { addFixedNozzle } from './engine-nozzle.js';
import { buildPod } from './exterior-pod.js';

// movingNozzle: leave the nozzle flaps out, for a jet that adds its own from createNozzle().
// wings: { left, right }, solids for each wing to be built into on its own (see buildWings).
// movers: an object that collects the flaperons, tailplanes and rudder to move them; without it they are fixed.
// pod: true hangs the targeting pod under the right of the intake (your own jet).
// tipMissiles: false leaves out the missiles on the wingtip rails (the loadout draws them instead).
export function buildExterior(solids, { movingNozzle = false, wings, movers, tipMissiles = true, pod = false } = {}) {
  buildBody(solids);
  buildWings(solids, wings, movers, tipMissiles);
  buildTail(solids, movers);
  if (pod) buildPod(solids);
  if (!movingNozzle) addFixedNozzle(solids);
}

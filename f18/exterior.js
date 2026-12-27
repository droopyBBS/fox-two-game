// The outside of the F/A-18C Hornet at 1:1 size, from three-view drawings and photos. Same contract
// as cockpit/exterior.js: the pilot's eye is the origin; z is metres behind it (negative is ahead).
import { buildBody } from './exterior-body.js';
import { buildIntakes } from './exterior-intake.js';
import { buildLex } from './exterior-lex.js';
import { buildWings } from './exterior-wings.js';
import { buildTail } from './exterior-tail.js';
import { buildDetails } from './exterior-details.js';
import { addF18FixedNozzles } from './nozzles.js';

// movingNozzle: leave the nozzle flaps out, for a jet that adds its own from createF18Nozzles().
// wings: { left, right }, solids for each wing to be built into on its own.
// movers: an object that collects the flaps, ailerons, stabilators and rudders to move them; without it they are fixed.
export function buildF18Exterior(solids, { movingNozzle = false, wings, movers } = {}) {
  buildBody(solids);
  buildIntakes(solids);
  buildLex(solids);
  buildWings(solids, wings, movers);
  buildTail(solids, movers);
  buildDetails(solids);
  if (!movingNozzle) addF18FixedNozzles(solids);
}

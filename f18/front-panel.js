// The Hornet's main instrument panel, laid out from photos of the real F/A-18C: the two DDIs high
// under the glareshield on either side of the up-front control, the HUD control panel and the MPCD
// below it, the engine and fuel display (IFEI) under the left DDI, the backup dials under the right
// one. Black instrument units on the grey cockpit structure. Positions are estimates read from the
// photos (config/f18-layout.js and f18/panel-numbers.js). The live screens are in glass.js.
import { rounded, cylinder } from '../cockpit/parts.js';
import { COLOR, FACE, PLATE } from './panel-numbers.js';
import { buildCoaming } from './coaming.js';
import { buildDisplays } from './ddu.js';
import { buildUfc } from './ufc.js';
import { buildHudPanel } from './hud-panel.js';
import { buildIfei } from './ifei.js';
import { buildStandby } from './standby.js';
import { buildSideColumns } from './side-columns.js';
import { buildLowerCentre } from './lower-centre.js';

export function buildF18FrontPanel(solids, decals) {
  // The black face plate, with a narrow centre pedestal reaching down between the knees.
  const { half, top, bottom, midHalf, midBottom, depth } = PLATE;
  solids.add(rounded(half * 2, top - bottom, depth, 0.006), COLOR.panel, [0, (top + bottom) / 2, FACE - depth / 2]);
  solids.add(rounded(midHalf * 2, bottom - midBottom + 0.01, depth, 0.004), COLOR.tub, [0, (bottom + midBottom) / 2 + 0.005, FACE - depth / 2]);
  // Grey structure behind and beside it, and the footwell.
  solids.add(rounded(0.84, 0.33, 0.02), COLOR.tub, [0, -0.455, FACE - 0.045]);
  solids.add(rounded(0.92, 0.55, 0.02), 0x3c4247, [0, -0.88, -1.09]);
  for (const side of [-1, 1]) solids.add(rounded(0.03, 0.34, 0.42), COLOR.tub, [side * 0.125, -0.79, -0.9]);

  buildCoaming(solids, decals);
  buildDisplays(solids, decals);
  buildUfc(solids, decals);
  buildHudPanel(solids, decals);
  buildIfei(solids, decals);
  buildStandby(solids);
  buildSideColumns(solids, decals);
  buildLowerCentre(solids, decals);
  // Mounting screws at the corners of the units.
  for (const [x, y] of SCREWS) solids.add(cylinder(0.0028, 0.0028, 0.003, 8), 0x6f7478, [x, y, FACE + 0.0145], [Math.PI / 2, 0, 0]);
}

// Spots on the bezels of the DDIs, the up-front control and the MPCD.
const SCREWS = [
  ...[-0.168, 0.168].flatMap((x) => [-0.07, 0.07].flatMap((dx) => [[x + dx, -0.329], [x + dx, -0.458]])),
  [-0.082, -0.314], [0.082, -0.314], [-0.058, -0.441], [0.058, -0.441], [-0.078, -0.666], [0.078, -0.666],
];

// The A-10's two side consoles and the walls above them. Each console is one painted face
// (console-left.js, console-right.js) with hardware standing on it; the working switches are drawn
// by switches.js, at the positions in config/a10-layout.js.
import { TOP, A10_LAYOUT } from '../config/a10-layout.js';
import { block } from '../cockpit/parts.js';
import { sheet } from './panel-kit.js';
import { consoleParts } from './console-parts.js';
import { paintLeft } from './console-left.js';
import { paintRight } from './console-right.js';
import { buildA10SideWalls } from './side-walls.js';

const BODY = 0x6f757c, FRONT = -0.66, BACK = 0.3;
const FLAT = [-Math.PI / 2, 0, 0];
const at = (id) => [...A10_LAYOUT.switches, ...A10_LAYOUT.indicators].find((item) => item.id === id).at;

export function buildA10Consoles(solids, decals) {
  for (const s of [-1, 1]) {
    solids.add(block(0.31, 0.36, BACK - FRONT), BODY, [s * 0.355, TOP - 0.181, (FRONT + BACK) / 2]);
    solids.add(block(0.006, 0.012, BACK - FRONT), BODY, [s * 0.2, TOP - 0.002, (FRONT + BACK) / 2]); // the raised inner lip
    sheet(decals, { left: s < 0 ? -0.51 : 0.2, right: s < 0 ? -0.2 : 0.51, top: FRONT, bottom: BACK },
      [s * 0.355, TOP + 0.0002, (FRONT + BACK) / 2], FLAT, (c) => {
        c.fill(s * 0.355, (FRONT + BACK) / 2, 0.31, BACK - FRONT, '#676d74');
        (s < 0 ? paintLeft : paintRight)(c, consoleParts(solids, c), at);
      }, 2000);
  }
  buildA10SideWalls(solids, decals);
}

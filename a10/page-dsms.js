// The A-10C's stores page (DSMS > STAT): the eleven stations as boxes, the picked bomb boxes filled,
// the profile in the middle and the gun's rounds at the bottom. Laid out from the DCS A-10C manual's
// picture (PLAN.md). Drawn on a square canvas of 384.
import { loadout } from '../sim/loadout.js';
import { GBU12 } from '../config/gbu12.js';
import { TGP } from '../config/tgp.js';
import { words } from './labels.js';

const GREEN = '#3dff6e', BLACK = '#020905';
// The sim's station names, as the A-10 numbers them.
const PYLON = { midL: 1, stn2L: 2, inL: 3, stn4L: 4, stn5L: 5, stn5R: 7, stn4R: 8, inR: 9, midR: 11 };
const POD = 10;                                      // the targeting pod's station
const NAMES = { aim9: 'AIM-9', gbu12: GBU12.name };
const W = 74, H = 38;

// Where station n's box is: [left, top].
const spot = (n) => (n === 6 ? [155, 32] : n < 6 ? [35, 50 + (5 - n) * 55.5] : [277, 50 + (n - 7) * 55.5]);

// r: the jet's readings (rounds, weapon).
export function drawDsms(g, r) {
  const arm = r.weapon;
  words(g, '\u2192PROF', 67, 14, 17, GREEN);
  words(g, '\u2192MSL', 129, 14, 17, GREEN);
  words(g, '\u2192SJET', 254, 14, 17, GREEN);
  words(g, '\u2192INV', 317, 14, 17, GREEN);
  g.strokeStyle = GREEN;
  g.lineWidth = 2;
  for (let n = 1; n <= 11; n++) {
    const [x, y] = spot(n);
    words(g, String(n), n === 6 ? 192 : n < 6 ? 19 : 367, n === 6 ? 17 : y + H / 2, 24, GREEN);
    const station = Object.keys(PYLON).find((id) => PYLON[id] === n);
    const store = station ? loadout.on(station) : null;
    const picked = !!store && arm?.name === NAMES[store];
    g.fillStyle = GREEN;
    if (picked) g.fillRect(x, y, W, H);
    g.strokeRect(x, y, W, H);
    const ink = picked ? BLACK : GREEN;
    if (n === POD) words(g, 'LITENING', x + W / 2, y + H / 2, 15, GREEN);
    if (!store) continue;
    words(g, NAMES[store] ?? store, x + W / 2, y + 12, 15, ink);
    if (store === 'gbu12') words(g, TGP.laserCode, x + W / 2, y + 28, 15, ink);
    const bx = n < 6 ? x + W + 2 : x - 14; // how many are on it, in a small box on the inner side
    g.fillStyle = GREEN;
    if (picked) g.fillRect(bx, y + 8, 12, 22);
    g.strokeRect(bx, y + 8, 12, 22);
    words(g, '1', bx + 6, y + 19, 15, ink);
  }
  if (arm?.bomb !== undefined) {
    words(g, 'CCRP', 192, 122, 16, GREEN);
    words(g, `M/${arm.name}`, 192, 150, 30, GREEN);
    g.beginPath(); g.moveTo(136, 168); g.lineTo(248, 168); g.stroke();
    words(g, 'SGL', 192, 182, 16, GREEN);
    words(g, 'N/T', 192, 196, 16, GREEN);
  } else if (arm?.name) words(g, arm.name, 192, 150, 30, GREEN);
  else words(g, 'GUNS', 192, 150, 30, GREEN);
  words(g, `${r.rounds ?? 0} CM`, 192, 292, 26, GREEN);
}

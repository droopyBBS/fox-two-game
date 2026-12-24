// The Hornet's A/G stores page and its menu (the TAC page), on the left DDI. Laid out from the DCS
// F/A-18C guides (PLAN.md): the wing seen from behind, "82LG" (the GBU-12) under its stations with
// the laser code, the selection boxed with RDY under its button.
import { loadout } from '../sim/loadout.js';
import { TGP } from '../config/tgp.js';
import { line, words, box, labels, osb, SIZE, BLACK } from './page-kit.js';

const NAMES = { aim9: '9X', aim120: '120C', gbu12: '82LG' };
// Station id -> [station number, x, y] as fractions of the screen.
const SPOTS = { tipL: [1, 0.15, 0.4], midL: [2, 0.25, 0.42], inL: [3, 0.35, 0.39], inR: [7, 0.65, 0.39], midR: [8, 0.75, 0.42], tipR: [9, 0.85, 0.4] };

export function drawF18Menu(g) {
  g.fillStyle = BLACK;
  g.fillRect(0, 0, SIZE, SIZE);
  labels(g, { 1: 'AZ/EL', 3: 'HUD', 4: 'RDR', 5: 'STORES', 6: 'FLIR', 13: 'SA', 17: 'EW', 18: 'MENU' });
  words(g, 'TAC', SIZE / 2, SIZE / 2, 30);
  box(g, SIZE / 2, SIZE / 2, 80, 40);
}

// status: what weapon is picked. rounds: gun rounds left.
export function drawF18AgStores(g, status, rounds) {
  g.fillStyle = BLACK;
  g.fillRect(0, 0, SIZE, SIZE);
  const bombs = loadout.count('gbu12', 'f18'), picked = status?.bomb !== undefined;
  labels(g, { 1: 'CODE', 3: 'EFUZ', 5: 'MODE', 6: bombs ? '82LG' : '', 11: 'GUN', 13: 'STEP', 14: 'UFC', 17: 'DATA', 18: 'MENU', 19: 'TONE', 20: 'PROG' });
  if (picked && bombs) {
    box(g, osb(6).x, 34, 58, 26);
    words(g, 'RDY', osb(6).x, 62, 20);
  }
  words(g, '578', SIZE / 2, 0.2 * SIZE, 22);
  for (const s of [-1, 1]) {
    line(g, SIZE * (0.5 + s * 0.05), SIZE * 0.29, SIZE * (0.5 + s * 0.38), SIZE * 0.36);
    line(g, SIZE * (0.5 + s * 0.05), SIZE * 0.32, SIZE * (0.5 + s * 0.38), SIZE * 0.36);
  }
  let boxed = false;
  for (const s of loadout.stations('f18')) {
    const spot = SPOTS[s.id];
    if (!spot) continue;
    const [number, fx, fy] = spot, x = fx * SIZE, y = fy * SIZE;
    words(g, String(number), x, y - 26, 16);
    const type = loadout.on(s.id, 'f18');
    if (!type) continue;
    const left = loadout.slots(s.id, 'f18').filter(Boolean).length;
    words(g, NAMES[type] ?? type, x, y, 20);
    if (left > 1) words(g, `x${left}`, x, y + 20, 17);
    if (type !== 'gbu12') continue;
    words(g, TGP.laserCode, x, y + (left > 1 ? 38 : 20), 16);
    if (picked && !boxed) { box(g, x, y, 56, 24); boxed = true; }
  }
  words(g, bombs ? 'ARM' : 'SAFE', SIZE / 2, 0.5 * SIZE, 24);
  words(g, 'PROG 1', SIZE / 2, 0.62 * SIZE, 21);
  line(g, SIZE * 0.43, SIZE * 0.645, SIZE * 0.57, SIZE * 0.645);
  words(g, 'MODE AUTO   EFUZ INST', SIZE / 2, 0.72 * SIZE, 18);
  words(g, `QTY ${bombs ? 1 : 0}   MULT 1`, SIZE / 2, 0.77 * SIZE, 18);
  words(g, `GUN ${rounds ?? 0}`, SIZE / 2, 0.85 * SIZE, 19);
}

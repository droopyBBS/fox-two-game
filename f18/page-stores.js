// The left DDI's stores page: the jet seen as a wing with its stations, what is still hanging on each
// (from the real loadout), the picked weapon boxed and the gun's rounds.
import { loadout } from '../sim/loadout.js';
import { line, words, box, labels, SIZE, BLACK } from './page-kit.js';

const NAMES = { aim9: '9X', aim120: '120C', gbu12: '82LG' };
// Station id -> place across the page and height under the wing line.
const SPOTS = { tipL: [62, 196], midL: [130, 250], inL: [192, 270], inR: [320, 270], midR: [382, 250], tipR: [450, 196] };

// status: what weapon is picked ({ name } is null for the gun). rounds: gun rounds left.
export function drawStores(g, status, rounds) {
  g.fillStyle = BLACK;
  g.fillRect(0, 0, SIZE, SIZE);
  labels(g, { 8: 'TK', 10: 'STEP', 16: 'JETT', 18: 'MENU', 20: 'SIM' });
  // The wing and nose, as a plan outline.
  const outline = [[256, 92], [272, 150], [280, 178], [462, 214], [462, 232], [292, 240], [286, 300], [336, 330], [336, 342], [256, 332]];
  outline.forEach(([x, y], i) => {
    const [px, py] = outline[Math.max(0, i - 1)];
    line(g, px, py, x, y, 2);
    line(g, SIZE - px, py, SIZE - x, y, 2);
  });
  let picked = false;
  for (const s of loadout.stations('f18')) {
    const [x, y] = SPOTS[s.id] ?? [];
    if (x === undefined) continue;
    line(g, x, y - 22, x, y - 8, 2);
    const type = loadout.on(s.id, 'f18');
    if (!type) continue;
    const left = loadout.slots(s.id, 'f18').filter(Boolean).length;
    words(g, NAMES[type] ?? type, x, y + 8, 24);
    if (left > 1) words(g, `x${left}`, x, y + 32, 20);
    if (!picked && status?.name && type === status.name.toLowerCase().replace('-', '')) {
      box(g, x, y + 8, 62, 30);
      picked = true;
    }
  }
  words(g, 'GUN', 256, 376, 28);
  words(g, String(rounds ?? 0), 256, 406, 28);
  if (!status?.name) box(g, 256, 376, 70, 32);
  words(g, status?.name ? status.name : 'A/A GUN', 256, 448, 24);
  words(g, 'MASTER ARM', 256, 66, 20);
}

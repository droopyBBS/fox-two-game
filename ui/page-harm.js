// The HARM's weapon page on the F-16's centre screen, drawn on the radar's canvas: the radars heard
// (HAS, the seeker as a sensor) and those only known by place (POS), the cursor, the marked one boxed,
// and whether it is armed. The real page has those as separate modes; one list is a stand-in. The real
// page's column layout is not public: the names, bearings, states and their places are stand-ins, and
// its buttons do nothing. What is on the list comes from sim/harm.js.
import { harm } from '../sim/harm.js';
import { loadout } from '../sim/loadout.js';
import { armament } from '../sim/arming.js';
import { DISPLAYS } from '../config/displays.js';

const GREEN = '#3f6', DIM = '#174', WHITE = '#fff', AMBER = '#fc3', RED = '#f43';
const LEFT = 36, RIGHT = 476, TOP = 128, BOTTOM = 410; // the list's box
const height = (share) => BOTTOM - share * (BOTTOM - TOP);

// R12: 12 degrees right of the nose.
const bearing = (degrees) => `${degrees < 0 ? 'L' : 'R'}${String(Math.round(Math.abs(degrees))).padStart(2, '0')}`;

export function drawHarmPage(ctx) {
  const words = (text, x, y, color = GREEN, size = 32) => {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(text, x, y);
  };
  const frame = (x, y, w, h, color, thick = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.strokeRect(x, y, w, h);
  };
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  words(harm.designated()?.known ? 'POS' : 'HAS', 60, 76); // the mode the marked one would be fired in
  words('TBL1', 190, 76);
  words('WIDE', 310, 76);
  words(`${loadout.count('harm', 'f16')} ${DISPLAYS.storeCodes.harm}`, RIGHT - 45, 76, GREEN, 28);
  words('THREAT', 130, 108, GREEN, 22);
  words('BRG', 290, 108, GREEN, 22);
  words('SIG', 410, 108, GREEN, 22);
  frame(LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP, DIM);

  const rows = harm.rows();
  for (const row of rows) {
    // dim: just gone quiet, or a known place too far off to fire at
    const y = height(row.share), color = row.state && (row.state !== 'POS' || row.fire) ? WHITE : DIM;
    words(row.code, 90, y, color, 38);
    words(row.name, 172, y, color, 24);
    words(bearing(row.bearing), 290, y, color, 30);
    words(row.state || '----', 410, y, row.state === 'LNCH' ? RED : color, 30);
    if (row.marked) frame(LEFT + 24, y - 20, RIGHT - LEFT - 32, 40, WHITE, 4);
  }
  if (!rows.length) {
    const lines = harm.live() ? ['NO TARGETS', 'ENEMY RADARS DESTROYED'] : ['NO ENEMY RADARS', 'ON THIS FLIGHT'];
    words(lines[0], ctx.canvas.width / 2, 240, GREEN, 32);
    words(lines[1], ctx.canvas.width / 2, 285, GREEN, 24);
  }
  // The cursor: two short upright bars, amber on a row.
  const at = harm.cursor(), y = height(at.y);
  ctx.strokeStyle = at.on ? AMBER : GREEN;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const x of [LEFT + 6, LEFT + 18]) { ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); }
  ctx.stroke();

  words({ arm: 'RDY', sim: 'SIM', off: '' }[armament.master()], ctx.canvas.width / 2, 450, GREEN, 40);
}

// The right DDI's air-to-air radar page, laid out like the Hornet's: left to right is the angle off
// the nose, bottom to top is distance. The radar itself, the cursor and the lock are the F-16's
// (ui/radar.js); this only draws them the Hornet way. The canvas is 512 x 500.
import { RADAR } from '../config/radar.js';
import { line, words, box, labels, osb, BLACK, DIM, GREEN } from './page-kit.js';

const LEFT = 58, RIGHT = 454, TOP = 82, BOTTOM = 426; // the scope
const across = (azimuth) => LEFT + ((azimuth / RADAR.azimuth + 1) / 2) * (RIGHT - LEFT);
const along = (share) => BOTTOM - share * (BOTTOM - TOP);
const triple = (heading) => String(Math.round(heading) % 360).padStart(3, '0');

// r: the jet's readings. view: { range, contacts, antenna, locked, cursor: { x, y, on } }.
export function drawHornetRadar(g, r, { range, contacts, antenna, locked, cursor }) {
  g.fillStyle = BLACK;
  g.fillRect(0, 0, 512, 500);
  g.save();
  g.scale(1, 500 / 512); // page-kit lays buttons out on a square

  labels(g, { 1: 'BIT', 5: 'ERASE', 6: 'RWS', 8: '6B', 9: '140\u00b0', 16: 'SIL', 18: 'MENU', 20: 'NCTR' });
  g.restore();
  const miles = Math.round(range / 1852);
  // Range arrows and the range itself, at the top right buttons (OSB 11 and 12).
  const up = (osb(11).y * 500) / 512, down = (osb(12).y * 500) / 512;
  words(g, '\u25b2', 492, up, 26);
  words(g, String(miles), 486, (up + down) / 2, 24);
  words(g, '\u25bc', 492, down, 26);

  box(g, (LEFT + RIGHT) / 2, (TOP + BOTTOM) / 2, RIGHT - LEFT, BOTTOM - TOP, 2);
  words(g, triple(r.heading), (LEFT + RIGHT) / 2, 64, 22);
  // Azimuth and range tick marks round the edge.
  for (let a = -30; a <= 30; a += 30) {
    line(g, across(a), TOP, across(a), TOP + 14);
    line(g, across(a), BOTTOM, across(a), BOTTOM - 14);
  }
  for (let i = 1; i < 4; i++) {
    line(g, LEFT, along(i / 4), LEFT + 14, along(i / 4));
    line(g, RIGHT, along(i / 4), RIGHT - 14, along(i / 4));
  }
  // Horizon bar in the middle of the scope, tilting with the jet.
  g.save();
  g.translate((LEFT + RIGHT) / 2, (TOP + BOTTOM) / 2 + Math.max(-90, Math.min(90, r.pitch * 3)));
  g.rotate((-r.bank * Math.PI) / 180);
  for (const s of [-1, 1]) {
    line(g, s * 34, 0, s * 130, 0, 2);
    line(g, s * 130, 0, s * 130, 14, 2);
  }
  g.restore();
  // Own speed and height.
  words(g, String(Math.round(r.knots)), LEFT, 446, 24, 'left');
  words(g, r.mach.toFixed(2), LEFT + 62, 446, 20, 'left');
  words(g, String(Math.round(r.feet / 10) * 10), RIGHT, 446, 24, 'right');

  // Antenna: a tick under the scope and one for its height on the left.
  const ax = across(antenna);
  line(g, ax, BOTTOM + 2, ax, BOTTOM + 12, 3);
  line(g, ax - 9, BOTTOM + 12, ax + 9, BOTTOM + 12, 3);
  line(g, LEFT - 14, (TOP + BOTTOM) / 2, LEFT - 2, (TOP + BOTTOM) / 2, 3);

  for (const c of contacts) {
    const x = across(c.azimuth), y = along(c.range / range);
    const turn = (c.course * Math.PI) / 180;
    if (c.id === locked) {
      // Locked: a star-like mark with its course, Mach is not known so height and range are shown.
      g.strokeStyle = GREEN;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 13, 0, Math.PI * 2);
      g.stroke();
      line(g, x, y, x + Math.sin(turn) * 36, y - Math.cos(turn) * 36, 3);
      words(g, String(Math.round((c.altitude * 3.28084) / 1000)), x - 26, y, 24, 'right');
      words(g, 'STT', LEFT + 10, TOP + 28, 24, 'left');
      words(g, `${(c.range / 1852).toFixed(1)} NM`, RIGHT - 10, TOP + 28, 22, 'right');
    } else {
      g.fillStyle = GREEN;
      g.fillRect(x - 10, y - 6, 20, 12); // a radar "brick"
      words(g, String(Math.round((c.altitude * 3.28084) / 1000)), x + 16, y, 20, 'left', DIM);
    }
  }
  // The designator: two short upright bars round the thumbstick's spot.
  const x = across(cursor.x * RADAR.azimuth), y = along(cursor.y);
  for (const s of [-1, 1]) line(g, x + s * 17, y - 17, x + s * 17, y + 17, cursor.on ? 6 : 3.5);
}

// The MPCD's horizontal situation page: a compass rose that turns with the jet, the aircraft in the
// middle, a pointer and the bearing and distance to the home runway, and the ground speed. The bottom
// of the glass is left clear for the game's text strip.
import { line, words, labels, SIZE, BLACK } from './page-kit.js';

const CX = 256, CY = 232, R = 122;
const rad = (d) => (d * Math.PI) / 180;
const triple = (d) => String(((Math.round(d) % 360) + 360) % 360).padStart(3, '0');

// heading in degrees; bearing (true, degrees) and miles to the home runway; speed: ground speed, knots.
export function drawHsi(g, { heading, bearing, miles, speed }) {
  g.fillStyle = BLACK;
  g.fillRect(0, 0, SIZE, SIZE);
  labels(g, { 3: 'MODE', 6: 'POS', 7: 'UFC', 10: 'DATA', 12: 'WYPT' }, 58);
  const point = (deg, r) => [CX + Math.sin(rad(deg - heading)) * r, CY - Math.cos(rad(deg - heading)) * r];
  for (let d = 0; d < 360; d += 10) {
    const [x1, y1] = point(d, R), [x2, y2] = point(d, R - (d % 30 ? 8 : 16));
    line(g, x1, y1, x2, y2, 2.5);
    if (d % 30) continue;
    const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] ?? String(d / 10);
    const [x, y] = point(d, R - 34);
    words(g, name, x, y, 24);
  }
  // Lubber line and heading readout.
  line(g, CX, CY - R - 16, CX, CY - R, 3);
  words(g, triple(heading), CX, CY - R - 30, 24);
  // Own aircraft.
  line(g, CX, CY - 24, CX, CY + 22, 3);
  line(g, CX - 26, CY + 2, CX + 26, CY + 2, 3);
  line(g, CX - 11, CY + 20, CX + 11, CY + 20, 3);
  // Pointer to home.
  const [hx, hy] = point(bearing, R + 2), [ix, iy] = point(bearing, R - 46);
  line(g, hx, hy, ix, iy, 5);
  const [tx, ty] = point(bearing + 180, R + 2), [ux, uy] = point(bearing + 180, R - 26);
  line(g, tx, ty, ux, uy, 2.5);
  words(g, `${triple(bearing)}\u00b0 ${miles.toFixed(1)}`, 478, 92, 22, 'right');
  words(g, 'HOME', 478, 116, 20, 'right');
  words(g, `GS ${Math.round(speed)}`, 34, 92, 22, 'left');
}

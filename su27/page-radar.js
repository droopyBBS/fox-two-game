// The N001 radar's picture on the head-down display: a view from above, your own aircraft at the
// bottom, north of the picture straight ahead. A contact is a mark with a line the way it flies and
// a bar across it as long as it is high; the locked one has a filled triangle over it. Scale in
// kilometres bottom left, the picked weapon and its launch range marks on the right. Laid out like
// the pictures in the DCS Su-27 manual. Drawn on the radar's canvas (ui/radar.js).
import { RADAR } from '../config/radar.js';
import { SU27_PAGE } from '../config/su27-weapons.js';
import { su27Wcs } from '../sim/su27-wcs.js';

const GREEN = '#4cf58c', DIM = '#1d6b40';
const W = 610, H = 500; // the display's shape; the canvas is narrower, so it is squeezed on to it
const OWN = [W / 2, 440], REACH = 390; // your aircraft, and the pixels to the top of the scale
const NAMES = { gun: 'ВПУ', r73: '73', r27r: '27Р', r27et: '27ЭТ' };

// A place so far off the nose (degrees) and so far out (share of the range).
const at = (azimuth, share) => {
  const a = azimuth * Math.PI / 180;
  return [OWN[0] + Math.sin(a) * share * REACH, OWN[1] - Math.cos(a) * share * REACH];
};

// view: { range, contacts, antenna, locked, cursor: { x, y, on } } from the radar.
export function drawSu27Radar(ctx, view) {
  const { range, contacts, antenna, locked, cursor } = view;
  const info = su27Wcs.info();
  ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
  ctx.fillStyle = '#07100c';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'butt';
  const line = (colour, width, ...points) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const words = (text, x, y, size = 30) => {
    ctx.fillStyle = GREEN;
    ctx.font = `bold ${size}px monospace`;
    ctx.fillText(text, x, y);
  };

  // The scan's two edges, the half range arc and where the antenna is.
  for (const a of [-RADAR.azimuth, RADAR.azimuth]) line(GREEN, 3, OWN, at(a, a ? 0.86 : 1));
  for (const share of [0.5, 1]) {
    ctx.strokeStyle = DIM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(OWN[0], OWN[1], share * REACH, -Math.PI / 2 - Math.PI / 3, -Math.PI / 2 + Math.PI / 3);
    ctx.stroke();
  }
  if (locked === null) line(DIM, 3, OWN, at(antenna, 1));
  line(GREEN, 4, [OWN[0], OWN[1] - 14], [OWN[0], OWN[1] + 20]);
  line(GREEN, 4, [OWN[0] - 18, OWN[1] + 4], [OWN[0] + 18, OWN[1] + 4]);
  line(GREEN, 4, [OWN[0] - 9, OWN[1] + 18], [OWN[0] + 9, OWN[1] + 18]);

  for (const c of contacts) {
    const [x, y] = at(c.azimuth, c.range / range);
    const turn = c.course * Math.PI / 180;
    line(GREEN, 4, [x, y], [x + Math.sin(turn) * SU27_PAGE.speedLine * 1.6, y - Math.cos(turn) * SU27_PAGE.speedLine * 1.6]);
    const half = 6 + Math.min(14, c.altitude / 800); // higher: a longer cross bar
    line(GREEN, 4, [x - Math.cos(turn) * half, y - Math.sin(turn) * half], [x + Math.cos(turn) * half, y + Math.sin(turn) * half]);
    ctx.fillStyle = GREEN;
    ctx.fillRect(x - 6, y - 6, 12, 12);
    if (c.id !== locked) continue;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 36); ctx.lineTo(x + 13, y - 36); ctx.lineTo(x, y - 15);
    ctx.fill();
  }
  // The designator the thumbstick moves: two short upright strokes.
  const [kx, ky] = at(cursor.x * RADAR.azimuth, cursor.y);
  for (const s of [-1, 1]) line(GREEN, cursor.on ? 7 : 4, [kx + s * 16, ky - 17], [kx + s * 16, ky + 17]);

  words(String(Math.round(range / 1000)), 46, H - 34, 36);
  line(GREEN, 3, [22, H - 62], [22, H - 14], [74, H - 14]);
  words(locked === null ? 'ОБЗ' : 'АТК', 52, 30);
  words('ППС', W - 52, 30, 26);
  words(NAMES[info.weapon] ?? '', W - 60, H - 30, 34);
  // The launch range marks up the right side, with the target's distance beside them.
  if (info.rmax) {
    const up = (metres) => OWN[1] - Math.min(1, metres / range) * REACH;
    const x = W - 30;
    line(GREEN, 3, [x, up(info.rmin)], [x, up(info.rmax)]);
    for (const [m, wide] of [[info.rmax, 18], [info.rtr, 11], [info.rmin, 18]]) line(GREEN, 4, [x - wide, up(m)], [x, up(m)]);
    const y = up(info.range);
    line(GREEN, 4, [x - 38, y - 8], [x - 24, y], [x - 38, y + 8]);
    words((info.range / 1000).toFixed(0), x - 62, y, 26);
  }
  if (info.shoot) words('ПР', W / 2, 30, 38);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

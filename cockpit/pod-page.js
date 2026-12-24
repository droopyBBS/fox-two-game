// The lettering of the targeting pod page, drawn over the pod's picture: laid out as on the F-16's
// TGP page (sources in PLAN.md). s is sim/tgp.js's status().
import { TGP } from '../config/tgp.js';
import { armament } from '../sim/arming.js';

const SIZE = 512, C = SIZE / 2;
const WHITE = '#f2f4f2';
const COLUMNS = [0.13, 0.315, 0.5, 0.685, 0.87]; // under the five buttons along the top and bottom
const ROWS = [0.15, 0.32, 0.5, 0.68, 0.85];      // beside the five buttons down each side

// Degrees as the page writes them: 036:23.820
function degrees(value) {
  const whole = Math.floor(Math.abs(value)), minutes = (Math.abs(value) - whole) * 60;
  return `${String(whole).padStart(3, '0')}:${minutes.toFixed(3).padStart(6, '0')}`;
}

export function drawPodPage(g, s, flash) {
  g.clearRect(0, 0, SIZE, SIZE);
  g.fillStyle = g.strokeStyle = WHITE;
  g.textBaseline = 'middle';
  g.lineCap = 'butt';

  // Outlined in black, so it reads over a pale picture.
  function text(value, x, y, size = 25, align = 'center') {
    g.font = `bold ${size}px monospace`;
    g.textAlign = align;
    g.lineWidth = 5;
    g.strokeStyle = '#000';
    g.strokeText(value, x, y);
    g.fillStyle = WHITE;
    g.fillText(value, x, y);
  }
  function lines(list, width = 5) {
    for (const [colour, extra] of [['#000', 3], [WHITE, 0]]) {
      g.strokeStyle = colour;
      g.lineWidth = width + extra;
      g.beginPath();
      for (const [x1, y1, x2, y2] of list) { g.moveTo(x1, y1); g.lineTo(x2, y2); }
      g.stroke();
    }
  }
  const down = (word, x, y) => [...word].forEach((letter, i) => text(letter, x, y + (i - (word.length - 1) / 2) * 21, 22));
  const top = (word, i) => text(word, SIZE * COLUMNS[i], 17);
  const bottom = () => {
    ['SWAP', 'SMS', 'HSD', 'TGP', 'DCLT'].forEach((word, i) => {
      if (word !== 'TGP') return text(word, SIZE * COLUMNS[i], SIZE - 17);
      g.fillStyle = WHITE;
      g.fillRect(SIZE * COLUMNS[i] - 33, SIZE - 31, 66, 28); // the page you are on
      g.fillStyle = '#000';
      g.font = 'bold 25px monospace';
      g.textAlign = 'center';
      g.fillText(word, SIZE * COLUMNS[i], SIZE - 17);
    });
  };

  if (!s.on) { // air-to-air master mode: the pod waits in standby
    ['STBY', '', 'WIDE', 'OVRD', 'CNTL'].forEach(top);
    text('1.0X', C, 48, 24);
    text('WHOT', SIZE - 16, SIZE * ROWS[0] + 14, 23, 'right');
    down('MT', 17, SIZE * ROWS[2]);
    down('NT', SIZE - 17, SIZE * ROWS[1]);
    down('STP', SIZE - 17, SIZE * ROWS[3]);
    bottom();
    return;
  }

  ['A-G', 'PTR', s.label, 'OVRD', 'CNTL'].forEach(top);
  text(`${s.zoom.toFixed(1)}X`, C, 48, 24);
  if (!s.point || s.range === undefined) return bottom();

  text(degrees(TGP.origin.north + s.point.north / 111320), 150, 46, 22);
  text(degrees(TGP.origin.east + s.point.east / (111320 * Math.cos(TGP.origin.north * Math.PI / 180))), 150, 68, 22);
  text(`+${Math.round(s.point.up * 3.281)}`, 190, 90, 22);
  text('HQ', 100, 98, 22);
  text(String(Math.round(Math.max(0, s.height) * 3.281 / 10) * 10), SIZE - 46, 50, 23, 'right');
  text('WHOT', SIZE - 16, SIZE * ROWS[0] + 14, 23, 'right');
  down('LST', 17, SIZE * ROWS[0] + 6);
  down('MT', 17, SIZE * ROWS[2]);
  down('NT', SIZE - 17, SIZE * ROWS[1]);
  down('SP', SIZE - 17, SIZE * ROWS[2]);
  down('CZ', SIZE - 17, SIZE * ROWS[3]);
  down('TGT', SIZE - 17, SIZE * ROWS[4] - 16);

  // North pointer: an N with an arrow through it, towards north as the picture sees it.
  g.save();
  g.translate(SIZE * 0.77, 88);
  g.rotate(-s.bearing * Math.PI / 180);
  g.scale(1, Math.max(0.65, Math.sin(s.down * Math.PI / 180))); // lies flat on the ground
  lines([[0, 34, 0, -34], [0, -34, -7, -22], [0, -34, 7, -22]], 4);
  g.restore();
  text('N', SIZE * 0.77, 88, 26);

  // Where the pod is looking from the jet: top is the nose, the middle is straight down.
  const out = Math.min(1, (90 + s.elevation) / 90) * (C - 46), a = s.azimuth * Math.PI / 180;
  const sx = C + Math.sin(a) * out, sy = C - Math.cos(a) * out;
  lines([[sx - 6, sy - 6, sx + 6, sy - 6], [sx + 6, sy - 6, sx + 6, sy + 6], [sx + 6, sy + 6, sx - 6, sy + 6], [sx - 6, sy + 6, sx - 6, sy - 6]], 3);

  // The crosshairs: long while you move them, short over an area, and a box when a vehicle is locked.
  const locked = s.id !== null;
  if (!(s.warning && !s.masked && !flash)) { // flashes as the jet is about to get in the way
    const gap = locked ? 30 : 16, long = s.slewing ? 118 : locked ? 58 : 80;
    lines([[C - long, C, C - gap, C], [C + gap, C, C + long, C], [C, C - long, C, C - gap], [C, C + gap, C, C + long]]);
    if (locked) lines([[C - 30, C - 22, C + 30, C - 22], [C + 30, C - 22, C + 30, C + 22], [C + 30, C + 22, C - 30, C + 22], [C - 30, C + 22, C - 30, C - 22]], 4);
  }
  if (s.view === 0) { // corner brackets: what NARO would show
    const h = C * (TGP.views[1].fov / s.fov), arm = h * 0.35;
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) lines([[C + x * h, C + y * h, C + x * (h - arm), C + y * h], [C + x * h, C + y * h, C + x * h, C + y * (h - arm)]], 4);
    }
  }

  if (s.masked === 'body') text('M', C + 70, SIZE * 0.74, 27);
  else {
    // With LASER ARM on: the laser's mode and code, and L, which flashes while it fires.
    const laser = armament.laser();
    const mark = laser && s.visible && (!armament.firing() || flash) ? ' L' : '';
    if (!s.slewing) text(`IR ${locked ? 'POINT' : 'AREA'}${mark}`, C, SIZE * 0.81, 24);
    if (laser) text(`CMBT ${TGP.laserCode}`, C, SIZE * 0.855, 24);
  }
  text(`${s.visible && armament.laser() ? 'L' : 'T'} ${(s.range / 1852).toFixed(1)}`, 34, SIZE * 0.88, 24, 'left');
  if (s.timeToGo !== null) {
    const t = Math.min(59999, Math.round(s.timeToGo));
    text(`${String(Math.floor(t / 60)).padStart(3, '0')}:${String(t % 60).padStart(2, '0')}`, SIZE - 30, SIZE * 0.88, 23, 'right');
  }
  bottom();
}

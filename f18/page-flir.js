// The Hornet's targeting FLIR page (ATFLIR), laid out from the DCS F/A-18C guides (PLAN.md): the pod's
// video with green lettering beside the 20 push buttons. s is sim/tgp.js's status().
import { TGP } from '../config/tgp.js';
import { words, box, labels, osb, SIZE, GREEN } from './page-kit.js';

const C = SIZE / 2;
const FOV = ['WFOV', 'MFOV', 'NAR'];

function line(g, x1, y1, x2, y2, width = 2.5) {
  for (const [colour, extra] of [['#000', 3], [GREEN, 0]]) {
    g.strokeStyle = colour;
    g.lineWidth = width + extra;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
}

// extra: { fall, speed, mach, feet } of the bomb in the air and the jet.
export function drawFlir(g, s, flash, { fall = null, knots = 0, mach = 0, feet = 0 } = {}) {
  g.clearRect(0, 0, SIZE, SIZE);
  const text = (value, x, y, size = 21, align = 'center') => {
    g.shadowColor = '#000';
    g.shadowBlur = 4;
    words(g, value, x * SIZE, y * SIZE, size, align);
    g.shadowBlur = 0;
  };
  const field = s.on ? FOV[s.view] : FOV[0];
  labels(g, { 6: field, 8: 'IR', 9: 'RTCL', 11: 'TRIG', 13: 'VVSLV', 14: 'UFC', 15: 'SETUP', 16: 'DCLTR', 17: 'LST', 18: 'MENU', 19: 'ALG', 20: 'WHT' });
  const rtcl = osb(9);
  box(g, rtcl.x, 34, 56, 26);
  text(`Z${(s.on ? s.zoom : 1).toFixed(1)}`, osb(6).x / SIZE, 0.115, 19);
  text(s.on ? 'OPR' : 'STBY', 0.04, 0.17, 21, 'left');
  if (!s.on) return;
  if (!s.point || s.range === undefined) return;

  const side = s.azimuth < 0 ? 'L' : 'R';
  text(`${Math.round(Math.abs(s.azimuth))}\u00b0 ${side}`, osb(8).x / SIZE, 0.115, 19);
  text(`${Math.round(s.elevation)}\u00b0`, 0.13, 0.51);
  text(TGP.laserCode, 0.86, 0.69, 19);
  text('LTD/R', 0.86, 0.73, 19);
  const north = TGP.origin.north + s.point.north / 111320;
  const east = TGP.origin.east + s.point.east / (111320 * Math.cos(TGP.origin.north * Math.PI / 180));
  text(`N ${north.toFixed(4)}`, 0.93, 0.16, 18, 'right');
  text(`E ${east.toFixed(4)}`, 0.93, 0.2, 18, 'right');
  text(`${Math.round(s.point.up * 3.281)} ELEV`, 0.93, 0.24, 18, 'right');
  if (s.masked === 'body') text('MASK', 0.5, 0.19, 26);
  else if (fall !== null && s.visible) { if (flash) text('LTD/R', 0.5, 0.19, 24); }
  else if (s.visible) text('L ARM', 0.5, 0.19, 22);

  // North arrow, upper left.
  g.save();
  g.translate(SIZE * 0.21, SIZE * 0.22);
  g.rotate(-s.bearing * Math.PI / 180);
  line(g, 0, 22, 0, -22);
  line(g, 0, -22, -6, -12);
  line(g, 0, -22, 6, -12);
  g.restore();
  text('N', 0.21, 0.22, 18);

  // The little diamond: where the pod looks from the jet (middle: straight down).
  const out = Math.min(1, (90 + s.elevation) / 90) * SIZE * 0.34, a = s.azimuth * Math.PI / 180;
  const dx = C + Math.sin(a) * out, dy = C - Math.cos(a) * out;
  for (const [x1, y1, x2, y2] of [[0, -8, 8, 0], [8, 0, 0, 8], [0, 8, -8, 0], [-8, 0, 0, -8]]) line(g, dx + x1, dy + y1, dx + x2, dy + y2, 2);

  // Reticle: corner brackets and a dot when tracking a target, open cross while slewing or on a spot.
  if (!(s.warning && !s.masked && !flash)) {
    if (s.id !== null) {
      const h = 34, arm = 13;
      for (const x of [-1, 1]) for (const y of [-1, 1]) {
        line(g, C + x * h, C + y * h, C + x * (h - arm), C + y * h);
        line(g, C + x * h, C + y * h, C + x * h, C + y * (h - arm));
      }
      g.fillStyle = GREEN;
      g.fillRect(C - 3, C - 3, 6, 6);
    } else {
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(g, C + x * 18, C + y * 18, C + x * 92, C + y * 92);
    }
  }
  if (fall !== null) text(`${Math.ceil(fall)} TTI`, 0.85, 0.45, 21);
  text(`${(s.range / 1852).toFixed(1)} TGT`, 0.85, 0.49);
  // Meterstick: how long this line is on the ground.
  line(g, SIZE * 0.55, SIZE * 0.6, SIZE * 0.65, SIZE * 0.6);
  text(`${Math.round(s.range * (s.fov * Math.PI / 180) * 0.1)}M`, 0.6, 0.57, 18);
  if (!s.slewing) text(s.id !== null ? 'AUTO' : 'SCENE', 0.36, 0.88);
  text(`${Math.round(knots)}`, 0.17, 0.84);
  text(`M ${mach.toFixed(2)}`, 0.17, 0.88, 19);
  text(`${Math.round(feet / 10) * 10}`, 0.84, 0.87);
}

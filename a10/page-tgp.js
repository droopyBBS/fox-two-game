// The lettering of the A-10C's targeting pod page (TGP), laid out from the DCS A-10C manual's pictures
// (PLAN.md): green button labels on black boxes, white symbology over the video, a green border while
// the pod is the sensor being worked. s is sim/tgp.js's status().
import { TGP } from '../config/tgp.js';

const SIZE = 512, C = SIZE / 2;
const GREEN = '#35ff5a', WHITE = '#f2f4f2';
const STEP = (0.022 / 0.122) * SIZE; // pixels between two buttons
export const column = (i) => C + i * STEP; // under button i (-2..2) of the top and bottom rows

function degrees(value, width) {
  const whole = Math.floor(Math.abs(value)), minutes = (Math.abs(value) - whole) * 60;
  return `${String(whole).padStart(width, '0')} ${minutes.toFixed(3).padStart(6, '0')}`;
}

// extra: { falling } whether a bomb of yours is in the air.
export function drawA10Tgp(g, s, flash, { falling = false } = {}) {
  g.clearRect(0, 0, SIZE, SIZE);
  g.textBaseline = 'middle';

  const text = (value, x, y, size = 22, align = 'center', colour = WHITE) => {
    g.font = `bold ${size}px monospace`;
    g.textAlign = align;
    g.lineWidth = 4;
    g.strokeStyle = '#000';
    g.strokeText(value, x, y);
    g.fillStyle = colour;
    g.fillText(value, x, y);
  };
  // A button's label: green on a black box, or black on green for what is selected.
  const label = (value, x, y, on = false, align = 'center') => {
    g.font = 'bold 23px monospace';
    const w = g.measureText(value).width + 6;
    const left = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    g.fillStyle = on ? GREEN : '#000';
    g.fillRect(left, y - 13, w, 26);
    g.fillStyle = on ? '#000' : GREEN;
    g.textAlign = 'center';
    g.fillText(value, left + w / 2, y + 1);
  };
  const line = (x1, y1, x2, y2, width = 3, colour = WHITE) => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };

  label('\u2192CNTL', column(-2), 15);
  label('A-G', column(-1), 15, s.on);
  label('STBY', column(0), 15, !s.on);
  label('A-A', column(1), 15);
  label('TAD', column(-2), SIZE - 15);
  label('TGP', column(-1), SIZE - 15, true);
  label('MAV', column(0), SIZE - 15);
  label('CDU', column(1), SIZE - 15);
  label('MSG', column(2), SIZE - 15);
  if (!s.on) return text('0', SIZE - 24, 45);

  g.strokeStyle = GREEN;
  g.lineWidth = 3;
  g.strokeRect(22, 24, SIZE - 44, SIZE - 50);
  label(s.label, 4, column(-2), false, 'left');
  text(`${Math.round(s.zoom > 1 ? s.zoom : 0)}Z`, 26, 42, 22);
  text('WHOT', SIZE - 8, 15, 22, 'right');
  label('LSS\u2299', SIZE - 4, column(-2), false, 'right');
  label('LSR\u2195', SIZE - 4, column(-1), false, 'right');
  if (!s.point || s.range === undefined) return;
  text(`${Math.round(Math.max(0, s.height) * 3.281 / 10) * 10}`, SIZE - 26, 45, 22, 'right');

  // North arrow, top right: points at north as the picture sees it.
  g.save();
  g.translate(SIZE * 0.79, SIZE * 0.15);
  g.rotate(-s.bearing * Math.PI / 180);
  line(0, 26, 0, -26);
  line(0, -26, -7, -15);
  line(0, -26, 7, -15);
  g.restore();
  text('N', SIZE * 0.79, SIZE * 0.15, 22);

  // The situation square: where the pod looks from the jet. Middle is straight down, above is ahead.
  const out = Math.min(1, (90 + s.elevation) / 90) * (C - 60), a = s.azimuth * Math.PI / 180;
  g.fillStyle = WHITE;
  g.fillRect(C + Math.sin(a) * out - 4, C - Math.cos(a) * out - 4, 8, 8);

  // Crosshairs with an open middle; corner brackets (what NARO would show) in WIDE; a box when locked.
  const masking = s.warning && !s.masked;
  if (!masking || flash) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(C + dx * 16, C + dy * 16, C + dx * 56, C + dy * 56);
    if (s.id !== null) { g.strokeStyle = WHITE; g.lineWidth = 3; g.strokeRect(C - 9, C - 9, 18, 18); }
  }
  if (s.view === 0) {
    const h = SIZE * 0.13, arm = SIZE * 0.045;
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        line(C + x * h, C + y * h, C + x * (h - arm), C + y * h);
        line(C + x * h, C + y * h, C + x * h, C + y * (h - arm));
      }
    }
  }
  // How wide the middle of the picture is, on the ground.
  text(`${Math.round(s.range * (s.fov * Math.PI / 180) * 0.3)}M`, SIZE * 0.77, SIZE * 0.46);

  const y = SIZE * 0.75;
  text('10', SIZE * 0.14, y, 24);
  if (!s.slewing) text(s.id !== null ? 'POINT' : 'AREA', SIZE * 0.44, y, 24);
  if (s.masked === 'body') text('M', SIZE * 0.61, y, 26);
  else if (s.visible && falling && flash) text('L', SIZE * 0.61, y, 26); // lasing: flashes
  else if (s.visible && !falling) text('L', SIZE * 0.61, y, 26);
  text(s.visible ? 'L' : 'T', SIZE * 0.71, y, 24);
  text((s.range / 1852).toFixed(1), SIZE * 0.84, y, 24);
  text(`L${TGP.laserCode}`, C, SIZE * 0.83, 20);
  const north = TGP.origin.north + s.point.north / 111320;
  const east = TGP.origin.east + s.point.east / (111320 * Math.cos(TGP.origin.north * Math.PI / 180));
  label(`N${degrees(north, 2)} E${degrees(east, 3)}`, C, SIZE * 0.875);
  label(`${Math.round(s.point.up * 3.281)}`, C, SIZE * 0.92);
}

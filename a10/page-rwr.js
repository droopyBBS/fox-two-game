// What the A-10's ALR-69 scope shows: your jet the middle dot, nose up, each radar at its bearing, the
// stronger ones nearer the middle. A bare label is searching, a steady circle round it has you locked,
// a flashing circle is guiding a missile (or is the missile, 'M'). No canvas is made here.
import { A10_RWR } from '../config/a10-rwr.js';

const BRIGHT = '#5dff70', DIM = '#1d6b33';
const flashing = (state) => state === 'launch' || state === 'missile';

// list: from rwr.list(own). seconds: the flight's clock. Returns everything the picture and the ML
// light depend on, so both redraw only when it changes.
export function a10RwrPicture(list, seconds) {
  const on = Math.floor(seconds * A10_RWR.flash) % 2 === 0;
  const symbols = [...list].sort((a, b) => a.priority - b.priority).slice(0, A10_RWR.max).map((t) => {
    const radius = A10_RWR.inner + (1 - t.strength) * A10_RWR.span;
    const angle = (t.bearing * Math.PI) / 180;
    return {
      label: t.label,
      x: Math.round(128 + Math.sin(angle) * radius),
      y: Math.round(128 - Math.cos(angle) * radius),
      circle: t.state === 'track' || (flashing(t.state) && on),
    };
  });
  return {
    symbols,
    timerUp: Math.floor(seconds * A10_RWR.timer) % 2 === 0,
    ml: on && list.some((t) => flashing(t.state)), // the CMSC's missile launch light
  };
}

function line(g, x1, y1, x2, y2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

function ring(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

// g: a 2d context 256 pixels square.
export function drawA10Rwr(g, { symbols, timerUp }) {
  g.fillStyle = '#020b05';
  g.fillRect(0, 0, 256, 256);
  // The graticule: three rings, the cross, and a tick every 15 degrees (longer at 45).
  g.strokeStyle = g.fillStyle = DIM;
  g.lineWidth = 3;
  for (const r of [20, 66, 122]) ring(g, 128, 128, r);
  for (let a = 0; a < 360; a += 15) {
    const sin = Math.sin((a * Math.PI) / 180), cos = Math.cos((a * Math.PI) / 180);
    const from = a % 90 === 0 ? 20 : a % 45 === 0 ? 88 : 104;
    line(g, 128 + sin * from, 128 - cos * from, 128 + sin * 122, 128 - cos * 122);
  }
  // The live trace: the centre dot, four noise bars and the cycle timer.
  g.strokeStyle = g.fillStyle = BRIGHT;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(128, 128, 3.5, 0, Math.PI * 2);
  g.fill();
  for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(g, 128 + sx * 9, 128 + sy * 9, 128 + sx * 20, 128 + sy * 20);
  line(g, 148, 128, 148, timerUp ? 119 : 137);
  g.font = 'bold 34px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const { label, x, y, circle } of symbols) {
    g.fillText(label, x, y + 1);
    if (circle) ring(g, x, y, 25);
  }
}

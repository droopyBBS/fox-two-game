// The F-16 HUD's AIM-120 symbols: the launch zone scale on the right, the steering circle and dot,
// the missile diamond on the locked jet, SHOOT, the break X, and A / T / LOST for your missile.
import * as THREE from 'three';
import { AMRAAM_CUES as C } from '../config/amraam-cues.js';

const MIDDLE = -0.05;                        // the steering circle's height (a slope, as hud.js)
const SCALE_X = 0.128, TOP = -0.082, BOTTOM = -0.152; // the launch scale
const MILE = 1852;

const toLock = new THREE.Vector3();
const miles = (metres) => (metres / MILE).toFixed(1).padStart(5, '0');

// Also on the radar page's scale: the marks, given where a range falls on it.
export function zoneMarks(g, x, y, half, aim) {
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  // Raero: a triangle. Rpi to Rmin: the bar. Inside it, the box up to Rtr.
  const top = y(aim.raero);
  g.beginPath();
  g.moveTo(x - half, top - half * 0.7); g.lineTo(x + half, top - half * 0.7); g.lineTo(x, top + half * 0.5);
  g.closePath();
  g.stroke();
  line(x - half, y(aim.rpi), x, y(aim.rpi));
  line(x, y(aim.rpi), x, y(aim.rmin));
  line(x - half, y(aim.rmin), x, y(aim.rmin));
  const rtr = y(Math.max(aim.rtr, aim.rmin));
  g.strokeRect(x - half, rtr, half, y(aim.rmin) - rtr);
}

// The target's range: a caret on the left of the scale with the closure in knots.
export function caret(g, x, y, size, closure) {
  g.beginPath();
  g.moveTo(x - size, y - size); g.lineTo(x, y); g.lineTo(x - size, y + size);
  g.stroke();
  g.textAlign = 'right';
  g.fillText(String(Math.round(closure * 1.94384)), x - size - 4, y);
}

// pen: { px, py, text, size (pixels per unit slope) }. info: sim/amraam-cues.js. locked: which way
// the locked jet lies in the world, or null. flash: the warnings' blink.
export function drawAmraamHud(g, { px, py, text, size }, info, flash, locked, jetQuaternion) {
  const { aim, shot } = info;
  g.lineWidth = 3;
  g.font = 'bold 25px monospace';
  if (shot) {
    const words = shot.state === 'LOST' ? (flash ? 'LOST' : '') : `${shot.state} ${Math.ceil(shot.seconds)}`;
    if (words) text(words, px(0.085), py(-0.168), 'right');
  } else if (aim && aim.activeIn) text(`A ${Math.ceil(aim.activeIn)}`, px(0.085), py(-0.168), 'right');
  if (!aim) { g.lineWidth = 4; return; }

  text(miles(aim.range), px(0.137), py(-0.168), 'right');
  const x = px(SCALE_X);
  const y = (range) => py(BOTTOM + (TOP - BOTTOM) * Math.min(1, Math.max(0, range / info.scale)));
  g.beginPath();
  g.moveTo(x, py(TOP)); g.lineTo(x, py(TOP) - 1); // the top of the scale: the radar's range
  g.moveTo(x - 10, py(TOP)); g.lineTo(x + 6, py(TOP));
  g.moveTo(x - 10, py(BOTTOM)); g.lineTo(x + 6, py(BOTTOM));
  g.stroke();
  zoneMarks(g, x, y, 11, aim);
  caret(g, x - 12, y(aim.range), 7, aim.closure);

  // The circle: larger the better the shot, and flashing with the diamond once in range.
  const [small, large] = C.asec;
  const good = aim.inRange ? Math.min(1, Math.max(0, (aim.rpi - aim.range) / Math.max(aim.rpi - aim.rtr, 1))) : 0;
  const radius = (small + (large - small) * good) * size;
  if (!aim.inRange || info.blink) {
    g.beginPath();
    g.arc(px(0), py(MIDDLE), radius, 0, Math.PI * 2);
    g.stroke();
  }
  const slope = Math.abs(aim.steer) >= 80 ? Math.sign(aim.steer) * C.steerHold
    : Math.max(-C.steerHold, Math.min(C.steerHold, Math.tan(aim.steer * Math.PI / 180)));
  g.beginPath();
  g.arc(px(slope), py(MIDDLE), 6, 0, Math.PI * 2);
  g.stroke();

  if (locked && (!aim.inRange || info.blink)) {
    toLock.copy(locked).applyQuaternion(jetQuaternion.clone().invert());
    if (toLock.z <= -0.3) {
      const cx = px(toLock.x / -toLock.z), cy = py(toLock.y / -toLock.z), r = 17;
      g.beginPath();
      g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy);
      g.closePath();
      g.stroke();
    }
  }
  if (C.shootWord && aim.inRange && info.blink) {
    g.font = 'bold 34px monospace';
    text('SHOOT', px(0), py(MIDDLE - large - 0.012));
  }
  if (aim.tooClose && flash) { // break X
    g.lineWidth = 6;
    const h = large * size * 1.4;
    g.beginPath();
    g.moveTo(px(0) - h, py(MIDDLE) - h); g.lineTo(px(0) + h, py(MIDDLE) + h);
    g.moveTo(px(0) + h, py(MIDDLE) - h); g.lineTo(px(0) - h, py(MIDDLE) + h);
    g.stroke();
  }
  g.lineWidth = 4;
}

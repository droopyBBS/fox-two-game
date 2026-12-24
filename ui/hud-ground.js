// The HUD in ground mode: a box round the spot the pod holds (crossed, at the edge of the glass,
// when the spot is outside it), "MASK TGP" when the jet hides the pod's view, the mode, and the
// slant range. With a GBU-12 picked: the steering line, the release cue and the time to impact.
import { armament } from '../sim/arming.js';

const LIMIT = { x: 0.12, top: 0.06, bottom: -0.155 }; // where the box is held on the glass (slopes)

// Minutes and seconds.
const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

// The line to fly along (it leans with your bank), and what to do about the trigger.
function drawBomb(g, { px, py, text, project }, { cue, fall, lost }, flash, masked) {
  if (cue) {
    const across = Math.min(7, Math.max(-7, cue.steer)); // held on the glass
    const top = project(4, across), bottom = project(-9, across);
    if (top && bottom) {
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(...top);
      g.lineTo(...bottom);
      g.stroke();
      g.lineWidth = 4;
    }
    const words = cue.noLaser ? 'NO LASER' : cue.ready ? (flash ? 'IN RNG' : '') : cue.close ? 'TOO CLOSE' : cue.wait !== null ? `REL ${clock(cue.wait)}` : '';
    if (words && !masked) text(words, px(0), py(-0.047)); // MASK TGP takes the same spot
  }
  if (fall !== null) text(`TOF ${Math.ceil(fall)}`, px(0.135), py(-0.121), 'right');
  if (lost && flash) text('LASER LOST', px(0), py(-0.165));
}

// pen: { px, py, text, project } from hud.js. s: sim/tgp.js's status(). flash: the warnings' blink.
// bomb: bomb-flight.js's status(), when the GBU-12 is picked.
export function drawGroundHud(g, pen, s, flash, bomb) {
  const { px, py, text } = pen;
  if (bomb && bomb.fall !== null && !s.on) text(`TOF ${Math.ceil(bomb.fall)}`, px(0.135), py(-0.121), 'right');
  if (!s.on || !s.sight) return;
  if (bomb) drawBomb(g, pen, bomb, flash, s.masked === 'body');
  g.font = 'bold 27px monospace';
  text('CCRP', px(-0.135), py(-0.167), 'left'); // under hud.js's left column
  text(`${s.visible && armament.lasing() ? 'L' : 'F'}${(s.range / 1852).toFixed(1).padStart(5, '0')}`, px(0.135), py(-0.098), 'right');

  const [forward, right, down] = s.sight;
  let x = right / Math.max(forward, 1e-3), y = -down / Math.max(forward, 1e-3);
  const inside = forward > 0 && Math.abs(x) <= LIMIT.x && y <= LIMIT.top && y >= LIMIT.bottom;
  if (!inside) { // towards it, held at the edge
    if (forward <= 0) [x, y] = [right * 1e3, -down * 1e3];
    const scale = Math.min(1, LIMIT.x / (Math.abs(x) || 1e-9), (y > 0 ? LIMIT.top : -LIMIT.bottom) / (Math.abs(y) || 1e-9));
    [x, y] = [x * scale, y * scale];
  }
  const cx = px(x), cy = py(y), half = 15;
  g.lineWidth = 3;
  g.strokeRect(cx - half, cy - half, half * 2, half * 2);
  if (inside) g.fillRect(cx - 2.5, cy - 2.5, 5, 5);
  else {
    g.beginPath();
    g.moveTo(cx - half, cy - half); g.lineTo(cx + half, cy + half);
    g.moveTo(cx + half, cy - half); g.lineTo(cx - half, cy + half);
    g.stroke();
  }
  g.lineWidth = 4;
  if (s.masked === 'body' || (s.warning && flash)) text('MASK TGP', px(0), py(-0.047));
}

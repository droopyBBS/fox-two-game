// The gun sight on the HUD, like the F-16's: a funnel trailing from the nose, as wide as a jet is at each
// range, and a ring on it at the target's range. Put the ring on the target and a burst hits it. The
// funnel bends with your turn and sinks with gravity (sim/gun-sight.js). Radar lock gives the ring's
// range; with none it sits at a plain default range.
import { GUN } from '../config/gun.js';
import { aimPath, atRange } from '../sim/gun-sight.js';

const S = GUN.sight;

// g: the HUD's canvas context. { px, py, text }: its slope-to-pixel maps and text helper.
// data: the readings, with rates, rounds and lockRange.
export function drawGunSight(g, { px, py, text }, data) {
  if (data.onGround || !data.rates || !data.rounds || data.crash) return;
  const path = aimPath({ velocity: data.velocity, rates: data.rates, g: data.g, pitch: data.pitch, bank: data.bank });
  const inside = path.filter((s) => s.range >= S.near && s.range <= S.far);
  if (inside.length < 2) return;

  g.lineWidth = 3;
  const side = (sign) => {
    g.beginPath();
    inside.forEach((s, i) => {
      const x = px(s.x + sign * (S.span / 2) / s.range), y = py(s.y);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  };
  side(-1);
  side(1);
  for (const range of S.ticks) { // a short bar across each edge at 500, 1000 and 1500 m
    const s = atRange(path, range), h = (S.span / 2) / s.range;
    for (const sign of [-1, 1]) {
      const x = px(s.x + sign * h), y = py(s.y);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + sign * 9, y); g.stroke();
    }
  }

  const locked = data.lockRange > 0;
  const range = locked ? Math.min(S.far, Math.max(S.near, data.lockRange)) : S.defaultRange;
  const ring = atRange(path, range);
  const x = px(ring.x), y = py(ring.y);
  g.beginPath(); g.arc(x, y, S.ring, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill();
  if (locked) {
    g.font = 'bold 22px monospace';
    text((range / 1000).toFixed(1), x, y + S.ring + 16);
  }
  g.lineWidth = 4;
}

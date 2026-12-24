// The A-10C's HUD in CCRP, over its normal symbols (hud-a10.js): the steering line, the release cue
// that comes down it (hold the trigger and the bomb leaves as it meets the reticle), an X through the
// cue when the release point has gone by, the target diamond, and the bomb's details. From the DCS
// A-10C manual's pictures (PLAN.md).
import { spotOnGlass } from './hud-ground-common.js';

const RETICLE_Y = -0.052; // slope: where the release cue ends up
const RUN_IN = 6;         // seconds to release at which the cue starts to come down
const CUE_TOP = 0.045;

// pen: { px, py, text, project }. s: sim/tgp.js's status(). bomb: bomb-flight.js's status().
export function drawA10Ground(g, { px, py, text, project }, s, flash, bomb, left) {
  g.lineWidth = 3;
  g.font = 'bold 20px monospace';
  if (bomb?.fall !== null && bomb) text(`${Math.ceil(bomb.fall)} TTI`, px(-0.139), py(-0.141), 'left');
  if (bomb) text(`M/GBU-12  ${left ?? ''}`, px(-0.139), py(-0.155), 'left');
  if (!s.on || !s.sight) return;

  text('CCRP', px(-0.06), py(0.03));
  text(`${s.visible ? 'L' : 'T'} ${(s.range / 1852).toFixed(1)}`, px(0.139), py(-0.141), 'right');
  text('TGP', px(0.139), py(-0.155), 'right'); // where the spot comes from

  // The target diamond.
  const spot = spotOnGlass(s.sight);
  const cx = px(spot.x), cy = py(spot.y), r = 13;
  g.setLineDash(spot.inside ? [] : [6, 5]);
  g.beginPath();
  g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath();
  g.stroke();
  g.setLineDash([]);
  if (spot.inside) g.fillRect(cx - 2, cy - 2, 4, 4);

  if (!bomb?.cue) return;
  const { cue } = bomb;
  // The reticle the cue comes down to, and the steering line through it.
  const across = Math.min(7, Math.max(-7, cue.steer));
  const top = project(4, across), bottom = project(-9, across);
  const x = top && bottom ? top[0] : px(0);
  g.beginPath(); g.arc(px(0), py(RETICLE_Y), 34, 0, Math.PI * 2); g.stroke();
  g.fillRect(px(0) - 2, py(RETICLE_Y) - 2, 4, 4);
  if (top && bottom) { g.beginPath(); g.moveTo(...top); g.lineTo(...bottom); g.stroke(); }

  const coming = cue.ready ? 0 : cue.wait !== null && cue.wait <= RUN_IN ? cue.wait / RUN_IN : null;
  const high = coming ?? 1;
  const y = py(RETICLE_Y + (CUE_TOP - RETICLE_Y) * high);
  g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.stroke();
  g.fillRect(x - 2, y - 2, 4, 4);
  if (cue.close || cue.noLaser) { // no release from here
    g.beginPath(); g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13); g.moveTo(x + 13, y - 13); g.lineTo(x - 13, y + 13); g.stroke();
  } else if (cue.wait !== null && !cue.ready) text(String(Math.ceil(cue.wait)), x + 32, y);
}

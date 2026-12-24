// The Hornet's HUD in A/G, AUTO delivery: the full-height steering line, the release cue that comes
// down it (hold the trigger and the bomb leaves when it arrives), the target diamond, and on the right
// FLIR, AUTO and the time to release, then the time to impact. From the DCS F/A-18C guides (PLAN.md).
import { spotOnGlass } from './hud-ground-common.js';

const RELEASE_Y = -0.045; // slope: where the cue meets the flight path
const RUN_IN = 10;        // seconds to release at which the cue starts to come down

export function drawF18Ground(g, { px, py, text, project }, s, flash, bomb) {
  g.font = 'bold 23px monospace';
  if (bomb && bomb.fall !== null) text(`${Math.ceil(bomb.fall)} TTI`, px(0.135), py(-0.098), 'right');
  if (!s.on || !s.sight) return;

  text('FLIR', px(0.135), py(-0.07), 'right');
  text('AUTO', px(0.135), py(-0.084), 'right');
  text(`${(s.range / 1852).toFixed(1)} TGT`, px(0.135), py(-0.155), 'right');

  const spot = spotOnGlass(s.sight);
  const cx = px(spot.x), cy = py(spot.y), r = 14;
  g.lineWidth = 3;
  if (spot.inside || flash) {
    g.beginPath();
    g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath();
    g.stroke();
    g.fillRect(cx - 2, cy - 2, 4, 4);
  }

  if (s.masked === 'body') text('MASK', px(0), py(0.047));
  else if (s.visible) text(bomb && bomb.fall !== null ? 'LTD/R' : 'L ARM', px(0), py(0.047));

  const cue = bomb?.cue;
  if (cue) {
    const across = Math.min(7, Math.max(-7, cue.steer));
    const top = project(8, across), bottom = project(-12, across);
    const x = top ? top[0] : px(0);
    if (top && bottom) { g.beginPath(); g.moveTo(...top); g.lineTo(...bottom); g.stroke(); }
    const coming = cue.ready ? 0 : cue.wait !== null && cue.wait <= RUN_IN ? cue.wait / RUN_IN : null;
    if (coming !== null) { // the release cue: a short bar coming down the line
      const y = py(RELEASE_Y + 0.08 * coming);
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x + 22, y); g.stroke();
      g.lineWidth = 3;
    }
    if (cue.wait !== null && !cue.ready) text(`${Math.ceil(cue.wait)} REL`, px(0.135), py(-0.098), 'right');
    if ((cue.close || cue.noLaser) && flash) { // too late, or no laser: break away
      const y = py(RELEASE_Y);
      g.beginPath(); g.moveTo(px(0) - 40, y - 40); g.lineTo(px(0) + 40, y + 40); g.moveTo(px(0) + 40, y - 40); g.lineTo(px(0) - 40, y + 40); g.stroke();
    }
  }
  if (bomb?.lost && flash) text('LASER LOST', px(0), py(-0.165));
  g.lineWidth = 4;
}

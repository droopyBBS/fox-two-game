// The A-10C's head-up display symbols, drawn in place of the F-16's on the same glass (ui/hud.js):
// plain speed and height numbers, the heading tape low down, the total velocity vector, the pitch
// ladder with tabs, the gun cross, funnel and reticle, and the Sidewinder's seeker circle.
import * as THREE from 'three';
import { F16 } from '../config/f16.js';
import { GUN } from '../config/gun.js';
import { aimPath, atRange } from '../sim/gun-sight.js';
import { runwayCue } from './runway-cue.js';

const GREEN = '#4dff86';
const FONT = (size) => `bold ${size}px monospace`;
const MIL_RETICLE = 0.025;   // the reticle's radius as a slope: 50 mils across
const TAPE = { y: -0.153, perDegree: 0.0027, half: 0.043 }; // the heading tape
const SEEKER = -0.022;       // where the Sidewinder looks before it locks, as a slope below the nose
const BOX = 2.2;             // degrees across the box round a locked plane

// g: the HUD's canvas context. { px, py, text, project }: its slope-to-pixel maps, text helper and
// the pitch ladder's projection. size: pixels per unit of slope. data, jetQuaternion, locked: as hud.js.
export function drawA10Hud(g, { px, py, text, project, size }, data, jetQuaternion, locked) {
  g.strokeStyle = g.fillStyle = GREEN;
  g.lineWidth = 3;
  g.textBaseline = 'middle';

  const line = (...points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
  const dot = (x, y, r = 2.5) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

  // Flight path ladder, every 5 degrees: tabs point to the horizon, dashed below it.
  g.font = FONT(20);
  for (let degrees = -85; degrees <= 85; degrees += 5) {
    for (const s of [-1, 1]) {
      const a = project(degrees, s * 0.7), b = project(degrees, s * 2);
      if (!a || !b) continue;
      g.setLineDash(degrees < 0 ? [10, 7] : []);
      line(a, b);
      g.setLineDash([]);
      if (!degrees) continue;
      const tab = project(degrees - Math.sign(degrees) * 0.4, s * 2);
      const out = project(degrees, s * 2.7);
      if (!tab || !out) continue;
      line(b, tab);
      // The number rolls with the ladder.
      g.save();
      g.translate(...out);
      g.rotate(Math.atan2(s * (b[1] - a[1]), s * (b[0] - a[0])));
      text(String(Math.abs(degrees)).padStart(2, '0'), 0, 0);
      g.restore();
    }
  }

  // Total velocity vector: a circle with lines up, left and right.
  const [u, v, w] = data.velocity;
  const ahead = Math.max(u, 1);
  const mx = px(THREE.MathUtils.clamp(v / ahead, -0.11, 0.11));
  const my = py(THREE.MathUtils.clamp(-w / ahead, -0.15, 0.065));
  circle(mx, my, 11);
  line([mx - 27, my], [mx - 11, my]);
  line([mx + 11, my], [mx + 27, my]);
  line([mx, my - 11], [mx, my - 22]);

  // Speed and height, no boxes. The speed flashes with a warning, like the master caution.
  g.font = FONT(32);
  if (!data.warning || data.flash) text(String(Math.round(data.knots)), px(-0.092), py(-0.052));
  text(String(Math.round(data.feet / 10) * 10), px(0.096), py(-0.052));
  g.font = FONT(23);
  // The velocity is in the jet's own axes, so the angle comes from the climb and the whole speed.
  const path = Math.round(Math.asin(THREE.MathUtils.clamp(data.climb / Math.max(1, Math.hypot(u, v, w)), -1, 1)) * 180 / Math.PI);
  text(String(path || 0), px(0.096), py(-0.07));
  text(data.g.toFixed(1), px(-0.118), py(0.038));

  // Heading tape with its caret.
  g.font = FONT(20);
  const heading = data.heading;
  for (let mark = Math.ceil((heading - 16) / 5) * 5; mark <= heading + 16; mark += 5) {
    const x = (mark - heading) * TAPE.perDegree;
    if (Math.abs(x) > TAPE.half) continue;
    if (mark % 10 === 0) {
      text(String(Math.round(((mark % 360) + 360) % 360 / 10) % 36).padStart(2, '0'), px(x), py(TAPE.y + 0.01));
      line([px(x), py(TAPE.y)], [px(x), py(TAPE.y - 0.004)]);
    } else dot(px(x), py(TAPE.y - 0.002));
  }
  line([px(0) - 9, py(TAPE.y - 0.015)], [px(0), py(TAPE.y - 0.006)], [px(0) + 9, py(TAPE.y - 0.015)], [px(0) - 9, py(TAPE.y - 0.015)]);

  // Lower right: radar height, and home as the steerpoint.
  g.font = FONT(20);
  const cue = runwayCue(data);
  const agl = Math.max(0, (data.height - F16.groundClearance) * 3.28084);
  const right = px(0.139);
  text(`${agl > 5000 ? 'XXXX' : Math.round(agl / 10) * 10}R`, right, py(-0.099), 'right');
  if (!data.onGround) {
    text('1/HOME', right, py(-0.113), 'right');
    text(`${cue.miles.toFixed(1)}M ${cue.steer}`, right, py(-0.127), 'right');
  }
  if (data.speedBrake) text('SPD BRK', right, py(-0.085), 'right');

  // Lower left: the gun's rounds (read live) and the picked weapon.
  const arm = data.weapon, left = px(-0.139);
  text(`CM/${data.rounds ?? 0}`, left, py(-0.099), 'left');
  if (arm?.name && arm.bomb === undefined) { // the bomb's lines are in hud-ground-a10.js
    text(`${arm.name}/${arm.left}`, left, py(-0.113), 'left');
    text(arm.cue, left, py(-0.127), 'left');
  } else if (!arm?.name) text(data.rounds ? 'ARM' : 'EMPTY', left, py(-0.113), 'left');

  // The gun cross: where the gun points.
  g.lineWidth = 4;
  line([px(0) - 8, py(0)], [px(0) + 8, py(0)]);
  line([px(0), py(0) - 8], [px(0), py(0) + 8]);
  g.lineWidth = 3;

  if (!arm?.name) gunSight(); else if (arm.bomb === undefined) seeker();

  // The Sidewinder's seeker circle. It doubles and flashes when it has a target.
  function seeker() {
    if (data.onGround) return;
    const x = px(0), y = py(SEEKER);
    if (!arm.ready) { circle(x, y, 24); return; }
    if (data.flash) circle(x, y, 24);
    circle(x, y, 15);
    line([x, y - 7], [x + 7, y], [x, y + 7], [x - 7, y], [x, y - 7]);
  }

  // The funnel (as wide as a jet at each range) and the reticle on it (sim/gun-sight.js). With no
  // radar the reticle sits at the default range.
  function gunSight() {
    // Put away with the gear down, to keep the landing picture clear.
    if (data.onGround || data.gear > 0 || !data.rates || !data.rounds || data.crash) return;
    const S = GUN.sight;
    const samples = aimPath({ velocity: data.velocity, rates: data.rates, g: data.g, pitch: data.pitch, bank: data.bank });
    const inside = samples.filter((s) => s.range >= S.near && s.range <= S.far);
    if (inside.length < 2) return;
    for (const sign of [-1, 1]) {
      const points = inside.map((s) => [px(s.x + sign * (S.span / 2) / s.range), py(s.y)]);
      const [x, y] = points[0];
      line([x + sign * 34, y - 26], ...points); // the flared mouth
    }
    const range = data.lockRange > 0 ? Math.min(S.far, Math.max(S.near, data.lockRange)) : S.defaultRange;
    const at = atRange(samples, range);
    const x = px(at.x), y = py(at.y), r = MIL_RETICLE * size;
    circle(x, y, r);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) line([x + dx * r, y + dy * r], [x + dx * (r + 12), y + dy * (r + 12)]);
    dot(x, y);
    for (const s of [-1, 1]) line([x + s * r * 0.62, y - 8], [x + s * r * 0.62, y + 8]); // moving target marks
    if (data.lockRange > 0) { // the analogue range bar, a clock turn for 12,000 feet, and nautical miles
      g.beginPath(); g.arc(x, y, r - 6, -Math.PI / 2, -Math.PI / 2 + Math.min(1, range / 3658) * Math.PI * 2); g.stroke();
      text((range / 1852).toFixed(1), x, y + r + 24);
    }
  }

  // The box round a locked plane, when it is within the glass.
  if (locked) {
    const to = locked.clone().applyQuaternion(jetQuaternion.clone().invert());
    if (to.z < -0.3) {
      const half = Math.tan(BOX * Math.PI / 360) * size;
      const x = px(to.x / -to.z), y = py(to.y / -to.z);
      g.strokeRect(x - half, y - half, half * 2, half * 2);
      dot(x, y);
    }
  }

  g.font = FONT(26);
  if (data.message) text(data.message, px(0), py(-0.112));
  if (data.warning && data.flash) {
    g.font = FONT(38);
    text(data.warning, px(0), py(-0.082));
  }
}

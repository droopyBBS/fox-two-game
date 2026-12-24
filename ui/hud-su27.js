// The Su-27S head-up display (ILS-31) in its navigation pictures, drawn on the shared glass
// (ui/hud.js): speed top left with the acceleration mark under it, heading tape top centre, height
// top right ("р" while it is the radio altimeter's), the aircraft mark that rolls against a level
// horizon line with the pitch on its end, the fixed bank marks round it, the steering ring, the mode
// and the distance. Metric, as in the real jet. Angle of attack and G are the game's addition.
import * as THREE from 'three';
import { F16 } from '../config/f16.js';
import { runwayCue } from './runway-cue.js';
import { SU27_HUD } from '../config/su27-systems.js';
import { drawSu27Combat } from './hud-su27-combat.js';

const GREEN = '#57ff8c';
const FONT = (size) => `${size}px monospace`;
const RAD = Math.PI / 180;
const BANK_MARKS = [15, 30, 45, 60]; // degrees of bank, each side

let last = { speed: 0, time: 0, accel: 0 };

// g: the HUD's canvas context. { px, py, text }: its slope-to-pixel maps and text helper.
// size: pixels per unit of slope. data: flight readings.
export function drawSu27Hud(g, { px, py, text, size }, data) {
  g.strokeStyle = g.fillStyle = GREEN;
  g.lineWidth = 3;
  g.textBaseline = 'middle';
  const line = (...points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
  const caret = (x, y) => line([x, y], [x + 10, y + 16], [x - 10, y + 16], [x, y]);

  // Indicated speed, its underline and the longitudinal acceleration mark (right is speeding up).
  const kmh = data.knots * 1.852;
  const now = performance.now(), passed = (now - last.time) / 1000;
  if (passed > 0.25 || passed < 0) {
    last = { speed: kmh, time: now, accel: passed < 1 && passed > 0 ? (kmh - last.speed) / passed : 0 };
  }
  const left = px(-0.094), right = px(0.096), top = py(0.066);
  g.font = FONT(34);
  if (!data.warning || data.flash) text(String(Math.round(kmh / 10) * 10), left, top);
  line([left - 36, top + 21], [left + 36, top + 21]);
  caret(left + THREE.MathUtils.clamp(last.accel * 1.2, -28, 28), top + 23);

  // Height: radio altimeter near the ground (to the metre), barometric above (to 10 m).
  const agl = Math.max(0, data.height - F16.groundClearance);
  const radio = agl < SU27_HUD.radioBelow;
  text(radio ? `${Math.round(agl)}р` : String(Math.round(data.altitude / 10) * 10), right, top);

  // Heading tape, in tens of degrees.
  g.font = FONT(21);
  const tape = 0.0031; // slope per degree
  for (let mark = Math.ceil((data.heading - 15) / 5) * 5; mark <= data.heading + 15; mark += 5) {
    const x = px((mark - data.heading) * tape);
    line([x, top + 8], [x, top + 19]);
    if (mark % 10 === 0) text(String(((Math.round(mark / 10) % 36) + 36) % 36).padStart(2, '0'), x, top - 8);
  }
  line([px(-15 * tape), top + 21], [px(15 * tape), top + 21]);
  caret(px(0), top + 23);

  // The horizon: a level line that moves with pitch, the pitch written on its right end. The
  // aircraft mark in the middle rolls against it.
  const horizon = py(THREE.MathUtils.clamp(-data.pitch * SU27_HUD.pitchSlope, -0.09, 0.045));
  line([px(-0.052), horizon], [px(0.052), horizon]);
  g.font = FONT(22);
  text(String(Math.round(data.pitch)), px(0.066), horizon);
  // Pitch rungs every 10 degrees, short and dashed below the horizon.
  g.font = FONT(17);
  for (let step = -80; step <= 80; step += 10) {
    const at = -(data.pitch - step) * SU27_HUD.pitchSlope;
    if (!step || at < -0.075 || at > 0.04) continue;
    g.setLineDash(step < 0 ? [7, 5] : []);
    line([px(0.028), py(at)], [px(0.05), py(at)]);
    g.setLineDash([]);
    text(String(step), px(0.064), py(at));
  }

  const cx = px(0), cy = py(0);
  const bank = data.bank * RAD;
  const turned = (x, y) => [cx + x * Math.cos(bank) - y * Math.sin(bank), cy + x * Math.sin(bank) + y * Math.cos(bank)];
  for (const s of [-1, 1]) line(turned(s * 16, 0), turned(s * 58, 0), turned(s * 58, 7));
  // Its centre: four short strokes round a gap.
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) line([cx + dx * 5, cy + dy * 5], [cx + dx * 14, cy + dy * 14]);

  // Fixed bank marks under the aircraft mark: three short bars level with it each side (small
  // angles), then slanted strokes at 15, 30, 45 and 60 degrees.
  const r = size * 0.045;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) line([cx + s * (r + 2), cy + i * 8], [cx + s * (r + 22 - i * 3), cy + i * 8]);
    for (const angle of BANK_MARKS.slice(1)) {
      const c = Math.cos(angle * RAD), d = Math.sin(angle * RAD);
      line([cx + s * c * r, cy + d * r], [cx + s * c * (r + 22), cy + d * (r + 22)]);
    }
  }

  // The steering ring towards the home runway, held on the glass, and the mode and distance.
  const cue = runwayCue(data);
  const landing = data.gear > 0.5;
  const combat = !!data.weapon?.su?.combat; // weapons armed: their symbols instead of the route's
  if (!data.onGround && !combat) {
    circle(cx + THREE.MathUtils.clamp(cue.turn * 4, -0.045 * size, 0.045 * size), cy - THREE.MathUtils.clamp(landing ? (-3 - data.pitch + data.alpha) * 6 : 0, -60, 60), 15);
  }
  if (combat) drawSu27Combat(g, { px, py, text, size }, data);
  else {
    g.font = FONT(26);
    text(data.onGround ? 'ВЗЛ' : landing ? 'ПОС' : 'МРШ', px(-0.094), py(-0.135));
    text((cue.miles * 1.852).toFixed(1), cx, py(-0.158));
  }
  g.lineWidth = 3;

  if (SU27_HUD.alphaAndG && !combat) {
    g.font = FONT(22);
    text(`α ${data.alpha.toFixed(0)}`, px(-0.128), py(-0.096), 'left');
    text(`n ${data.g.toFixed(1)}`, px(-0.128), py(-0.114), 'left');
  }
  if (data.message) { g.font = FONT(24); text(data.message, cx, py(-0.112)); }
  if (data.warning && data.flash) {
    g.font = `bold ${FONT(36)}`;
    text(data.warning, cx, py(-0.084));
  }
}

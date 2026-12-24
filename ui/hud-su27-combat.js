// The Su-27S HUD with the weapons armed, on top of speed, height, heading and attitude
// (hud-su27.js). Search: contacts as rows of dots, left to right by angle, bottom to top by
// distance. Attack: range scale with the launch marks, a circle on the target, ПР when a launch is
// allowed. Gun: the funnel, and with a lock the cross, range and rounds left in quarters.
// After the DCS Su-27 manual's HUD pictures; sizes are estimates.
import { drawGunSight } from './gun-sight.js';
import { su27Wcs } from '../sim/su27-wcs.js';
import { SU27_WCS } from '../config/su27-weapons.js';
import { RADAR } from '../config/radar.js';
import { GUN } from '../config/gun.js';

const NAMES = { gun: 'ВПУ', r73: '73', r27r: '27Р', r27et: '27ЭТ' };
const MODES = { scan: 'ОБЗ ДВБ', stt: 'АТК ДВБ', helmet: 'ШЛЕМ', gun: 'ВПУ' };

// g, { px, py, text, size } as for drawSu27Hud. data: flight readings, with weapon.su.
export function drawSu27Combat(g, { px, py, text, size }, data) {
  const info = data.weapon.su, scope = su27Wcs.scope(), font = (s) => { g.font = `${s}px monospace`; };
  const line = (...points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };

  font(26);
  text(MODES[info.mode], px(-0.096), py(-0.135));
  const left = info.weapon === 'gun' ? Math.ceil(((data.rounds ?? 0) / GUN.rounds) * 4) : data.weapon.left;
  text(`${NAMES[info.weapon]} ${left}`, px(0.094), py(-0.135));
  if (scope) { font(20); text('ИЗЛ', px(-0.128), py(0.02)); }

  // Search: the radar's contacts, a row of two dots each, and the scan's azimuth bar below.
  if (info.mode === 'scan' && scope && !data.onGround) {
    const across = (azimuth) => px((azimuth / RADAR.azimuth) * 0.085);
    const along = (range) => py(-0.1 + Math.min(1, range / scope.range) * 0.135);
    for (const c of scope.contacts) for (const dx of [-5, 5]) g.fillRect(across(c.azimuth) + dx - 3, along(c.range) - 3, 6, 6);
    const x = across(scope.cursor.x * RADAR.azimuth), y = along(scope.cursor.y * scope.range);
    for (const s of [-1, 1]) line([x + s * 14, y - 9], [x + s * 14, y + 9]);
    g.fillRect(px(-0.05), py(-0.172), px(0.05) - px(-0.05), 6);
    font(20);
    text(String(Math.round(scope.range / 1000)), px(-0.128), py(0.04));
  }

  // The range scale on the left: the three launch marks and an arrow at the target.
  if (info.dir && scope && info.weapon !== 'gun') {
    const x = px(-0.128), low = -0.09, tall = 0.11;
    const at = (metres) => py(low + Math.min(1, metres / scope.range) * tall);
    line([x, at(0)], [x, at(scope.range)]);
    for (const [m, wide] of [[info.rmax, 17], [info.rtr, 11], [info.rmin, 17]]) line([x, at(m)], [x + wide, at(m)]);
    const y = at(info.range);
    line([x - 18, y - 8], [x - 2, y], [x - 18, y + 8]);
    font(18);
    text((info.range / 1000).toFixed(1), x + 8, at(0) + 16);
    text(String(Math.round(info.closure * 3.6)), x + 34, y);
  }

  // A circle over the target, held at the edge of the glass when it is outside.
  if (info.dir) {
    const [f, r, d] = info.dir;
    if (f > 0.3) {
      const x = Math.max(-0.12, Math.min(0.12, r / f)), y = Math.max(-0.16, Math.min(0.07, -d / f));
      g.setLineDash(x === r / f && y === -d / f ? [] : [5, 5]);
      circle(px(x), py(y), 17);
      g.setLineDash([]);
    }
  }
  // Where the helmet or the antenna points against the nose: a dot.
  if (info.dir) g.fillRect(px(info.dir[1] * 0.04) - 4, py(-info.dir[2] * 0.04) - 4, 8, 8);
  if (info.shoot || (info.guiding && data.flash)) {
    g.font = 'bold 38px monospace';
    text(info.shoot ? 'ПР' : 'А', px(0), py(-0.072));
  }

  if (info.weapon !== 'gun') return;
  drawGunSight(g, { px, py, text }, data);
  if (data.lockRange > 0 && data.lockRange < SU27_WCS.gunRange) { // the aiming cross, and the range bar round it
    const r = size * 0.02, cx = px(0), cy = py(0.022);
    line([cx - 9, cy], [cx + 9, cy]);
    line([cx, cy - 9], [cx, cy + 9]);
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (data.lockRange / SU27_WCS.gunRange));
    g.stroke();
  }
}

// The IFEI (engine and fuel display) under the left DDI, like the real one: a tall window of engine
// numbers on the left (live lines: ifei-lines.js), a column of buttons, and the fuel window (live:
// fuel-gauge.js) above the clock window on the right.
import { IFEI, COLOR } from './panel-numbers.js';
import { at, box, push } from './panel-kit.js';
import { sheet, R, T, GREEN } from './panel-faces.js';

export function buildIfei(solids, decals) {
  const s = at(solids, decals, IFEI.x, IFEI.y);
  const [w, h] = IFEI.size;
  box(s, w, h, IFEI.depth - 0.009, COLOR.bezel, 0, 0); // its face stays under the live windows
  const top = IFEI.depth - 0.009 + 0.0004;
  const window_ = (px, py, ww, wh, items, glow) => s.decal(ww, wh, sheet(ww, wh, '#030c07', items), [px, py, top], { glow, density: 3200 });
  window_(IFEI.engineX, 0, 0.074, 0.08, [R(0, 0, 0.074, 0.08, '#06190d')], true);
  window_(IFEI.fuel[0], IFEI.fuel[1], IFEI.fuel[2], IFEI.fuel[3], [], true);
  window_(IFEI.time[0], IFEI.time[1], IFEI.time[2], IFEI.time[3],
    [T('10:24:36', 0, 0.006, 0.0085, GREEN), T('ET 00:00', 0, -0.007, 0.0065, GREEN)], true);
  const words = (text, px, py, ww) => s.decal(ww, 0.006, sheet(ww, 0.006, '#141517', [T(text, 0, 0, 0.0044, '#e4e4de')]), [px, py, top + 0.0002], { density: 3600 });
  words('L  ENGINE  R', IFEI.engineX, 0.045, 0.05);
  words('FUEL', IFEI.fuel[0], 0.045, 0.022);
  words('TIME', IFEI.time[0], -0.0085, 0.022);
  ['MODE', 'QTY', 'UP', 'DN', 'ZONE', 'ET'].forEach((name, i) => {
    const py = 0.033 - i * 0.0143;
    push(s, IFEI.buttonX, py, 0.016, 0.01, COLOR.key, IFEI.depth - 0.009);
    s.decal(0.015, 0.008, sheet(0.015, 0.008, '#2e3134', [T(name, 0, 0, 0.0044, '#f4f4ee')]), [IFEI.buttonX, py, IFEI.depth - 0.009 + 0.0082], { density: 3600 });
  });
}

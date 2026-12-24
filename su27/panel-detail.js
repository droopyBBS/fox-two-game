// The front panel's depth: raised rings round the round instruments, screw heads, small knobs and
// toggles standing out of it, and the two angled flanks that carry it out to the side walls.
import * as THREE from 'three';
import { PANEL, GAUGES } from '../config/su27-layout.js';
import { block, cylinder } from '../cockpit/parts.js';
import { sheet, random, TEAL, BLACK, INK, RED } from './panel-kit.js';

const RING = 0x1c1f21, SCREW = 0xaab2b4, KNOB = 0x17191a, METAL = 0xc4c9cc, BODY = 0x6c9092;
const UP = [Math.PI / 2, 0, 0]; // a cylinder standing out of the panel

export function screwHead(solids, x, y, z = PANEL + 0.001, r = 0.0028) {
  const turn = random() * Math.PI;
  solids.add(cylinder(r * 0.8, r, 0.0024, 8), SCREW, [x, y, z], UP);
  solids.add(block(r * 1.5, r * 0.35, 0.0006), 0x222a2c, [x, y, z + 0.0014], [0, 0, turn]);
}
export function frontKnob(solids, x, y, z = PANEL, r = 0.0065) {
  solids.add(cylinder(r * 1.25, r * 1.35, 0.004, 14), 0x3a4042, [x, y, z + 0.002], UP);
  solids.add(cylinder(r * 0.85, r, 0.012, 12), KNOB, [x, y, z + 0.01], UP);
  solids.add(block(r * 0.3, r * 1.1, 0.001), 0xe8e8e0, [x, y + r * 0.35, z + 0.0165]);
}
function frontToggle(solids, x, y, z = PANEL) {
  solids.add(cylinder(0.0045, 0.005, 0.004, 10), 0x8d9497, [x, y, z + 0.002], UP);
  solids.add(cylinder(0.0017, 0.0024, 0.015, 8), METAL, [x, y - 0.002, z + 0.01], [Math.PI / 2 + 0.3, 0, 0]);
}

export function buildSu27PanelDetail(solids, decals) {
  // A ring standing proud of each round face, and the screws of its flange.
  for (const [name, [x, y, r]] of Object.entries(GAUGES)) {
    solids.add(new THREE.TorusGeometry(r * 1.045, Math.max(0.0022, r * 0.065), 8, 28), RING, [x, y, PANEL + 0.0012]);
    if (name === 'adi' || name === 'hsi') continue;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) screwHead(solids, x + sx * r * 0.86, y + sy * r * 0.86);
  }
  // The plates' own screws.
  for (const x of [-0.322, -0.224, -0.137, -0.025, 0.063, 0.161, 0.255, 0.322]) {
    for (const y of [-0.351, -0.497]) screwHead(solids, x, y, PANEL + 0.001, 0.0032);
  }
  // Setting knobs under the instruments and the trim toggles low in the middle.
  for (const [x, y] of [[-0.215, -0.414], [-0.043, -0.418], [-0.125, -0.517], [-0.04, -0.517], [-0.206, -0.497]]) frontKnob(solids, x, y);
  for (const x of [-0.092, -0.052, 0.018, 0.06]) frontToggle(solids, x, -0.565);
  for (const x of [-0.3, -0.27]) frontToggle(solids, x, -0.57);

  // The flanks: from the panel's ends back to the side walls.
  flank(solids, decals, [0.335, -0.737], [0.464, -0.618], (c, u, half) => {
    for (const [y, name, mark] of [[-0.4, 'КИСЛОРОД', 'кг/см²'], [-0.49, 'АВАР ШАССИ', 'ГИДРО']]) {
      c.dial(u - 0.028, y, 0.027, { ticks: [225, 495, 27], labels: [[225, '0'], [315, '1'], [405, '2'], [495, '3']], title2: mark, size: 0.26 });
      c.line([[u - 0.028, y], [u - 0.028 + (random() - 0.5) * 0.03, y + 0.017]], INK, 0.0018);
      c.plate(name, u - 0.02, y - 0.039, 0.005);
    }
    for (let i = 0; i < 4; i++) c.lamp(u + 0.04, -0.38 - i * 0.022, 0.03, 0.015, i === 1 ? '#3d3012' : '#232527', ['ПОЖАР', 'ОБЛЕД', 'КАБИНА', 'ВОЗДУХ'][i]);
    c.fill(u, -0.57, 0.11, 0.05, BLACK); // the game's readout strip sits here
    c.fill(u + 0.04, -0.49, 0.02, 0.05, RED);
    c.text('АВАР', u + 0.04, -0.49, 0.0065, INK, 0.018);
  });
  flank(solids, decals, [-0.464, -0.618], [-0.384, -0.729], (c, u) => {
    c.plate('УСИЛЕНИЕ  ЯРКОСТЬ', u, -0.368, 0.0055);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.disc(u - 0.025 + i * 0.05, -0.395 - j * 0.045, 0.012, '#24282a');
    c.plate('РЛС · ОЛС · ШЛЕМ', u, -0.477, 0.0055);
    c.plate('ЗАХВ АВТ / РУЧН', u, -0.51, 0.0052);
    c.plate('ПОДСВЕТ', u, -0.565, 0.0055);
    for (let i = 0; i < 3; i++) c.lamp(u - 0.034 + i * 0.034, -0.588, 0.026, 0.016);
  });
  // Knobs and toggles on the flanks, turned with them.
  const on = ([x0, z0], [x1, z1], s, y) => [x0 + (x1 - x0) * s, y, z0 + (z1 - z0) * s];
  for (const s of [0.32, 0.7]) for (const y of [-0.395, -0.44]) {
    const [x, , z] = on([-0.464, -0.618], [-0.384, -0.729], s, y);
    frontKnob(solids, x + 0.003, y, z + 0.001, 0.008);
  }
  for (const s of [0.25, 0.5, 0.75]) {
    const [x, y, z] = on([-0.464, -0.618], [-0.384, -0.729], s, -0.533);
    frontToggle(solids, x, y, z);
  }
  // The silver fresh-air nozzle high on the right.
  solids.add(cylinder(0.024, 0.026, 0.028, 20), 0xbfc4c6, [0.425, -0.335, -0.66], [1.4, -0.6, 0]);
  solids.add(cylinder(0.012, 0.014, 0.022, 16), 0xd8dcdd, [0.418, -0.335, -0.643], [1.4, -0.6, 0]);
}

// One flank between two points [x, z] given left to right as seen; draw(c, u, halfWidth) paints it,
// u being the middle across.
function flank(solids, decals, [x0, z0], [x1, z1], draw) {
  const w = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
  const mid = [(x0 + x1) / 2, -0.485, (z0 + z1) / 2];
  const out = [Math.sin(turn), 0, Math.cos(turn)];
  solids.add(block(w + 0.012, 0.29, 0.02), BODY, [mid[0] - out[0] * 0.011, mid[1], mid[2] - out[2] * 0.011], [0, turn, 0]);
  const u = (x0 + x1) / 2;
  sheet(decals, { left: u - w / 2, right: u + w / 2, top: -0.342, bottom: -0.628 }, mid, [0, turn, 0], (c) => {
    c.panel(u, -0.485, w, 0.286, null, TEAL);
    draw(c, u, w / 2);
  }, 2000);
}

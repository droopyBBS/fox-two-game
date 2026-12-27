// The side walls between each console and the canopy sill: painted panels with their equipment
// (power row, flare and identification boxes and gauges on the right; the lever markings, oxygen
// and ventilation on the left), and the hoses and cable bundles that run under the sills.
import * as THREE from 'three';
import { TOP } from '../config/su27-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { sheet, random, TEAL, BLACK, INK, RED } from './panel-kit.js';
import { hose, bevel } from './hardware.js';

const FRONT = -0.6, BACK = 0.36, LOW = TOP + 0.002, HIGH = -0.487, FACE = 0.458;

export function buildSu27Walls(solids, atlas) {
  for (const s of [-1, 1]) {
    // u runs to the viewer's right: back on the right wall, forward on the left one.
    const u = (z) => s * z;
    const [a, b] = [u(FRONT), u(BACK)].sort((p, q) => p - q);
    sheet(atlas, { left: a, right: b, top: HIGH, bottom: LOW }, [s * FACE, (HIGH + LOW) / 2, (FRONT + BACK) / 2], [0, -s * Math.PI / 2, 0], (c) => {
      c.fill((a + b) / 2, (HIGH + LOW) / 2, b - a, HIGH - LOW, '#5f8286');
      const p = (z0, z1, y0, y1, title, colour) => c.panel(u((z0 + z1) / 2), (y0 + y1) / 2, Math.abs(z1 - z0), y1 - y0, title, colour);
      (s > 0 ? paintRight : paintLeft)(c, u, p);
      // Grime along the foot and under the sill.
      for (const [y, h, shade] of [[LOW + 0.008, 0.016, 0.28], [LOW + 0.022, 0.012, 0.13], [HIGH - 0.006, 0.014, 0.4], [HIGH - 0.02, 0.014, 0.18]]) {
        c.fill((a + b) / 2, y, b - a, h, `rgba(6,14,16,${shade})`);
      }
    }, 1900);
    (s > 0 ? solidRight : solidLeft)(solids);
    plumbing(solids, s);
  }
}

// A knob or a toggle standing out of a wall (s: which side).
function wallKnob(solids, s, z, y, r = 0.009, colour = 0x1d2022) {
  solids.add(cylinder(r, r * 1.15, 0.014, 12), colour, [s * (FACE - 0.007), y, z], [0, 0, Math.PI / 2]);
  solids.add(block(0.001, r * 1.2, r * 0.28), 0xeef0e8, [s * (FACE - 0.0145), y + r * 0.3, z]);
}
function wallToggle(solids, s, z, y, tip) {
  solids.add(cylinder(0.0055, 0.0062, 0.004, 10), 0x9aa1a4, [s * (FACE - 0.002), y, z], [0, 0, Math.PI / 2]);
  solids.add(cylinder(0.0022, 0.003, 0.016, 8), 0xc4c9cc, [s * (FACE - 0.01), y - 0.003, z], [0, 0, s * (Math.PI / 2 - 0.35)]);
  solids.add(cylinder(0.004, 0.0034, 0.007, 8), tip, [s * (FACE - 0.019), y - 0.0065, z], [0, 0, s * (Math.PI / 2 - 0.35)]);
}

function paintRight(c, u, p) {
  p(-0.57, -0.19, -0.61, -0.515, 'П И Т А Н И Е');
  ['ЭКРАН', 'УКВ', 'КВ', 'ОПОЗН', 'ИНДИК', 'ОПС', 'СУО'].forEach((t, i) => c.plate(t, u(-0.53 + i * 0.05), -0.556, 0.0058));
  p(-0.57, -0.36, -0.722, -0.612);
  c.plate('АВАР ПВД', u(-0.54), -0.635, 0.0062);
  p(-0.35, -0.19, -0.722, -0.612, null, '#688c90');
  c.plate('СТАБИЛИЗАТОР', u(-0.27), -0.63, 0.0062);
  c.plate('КАБР · ПИКИР', u(-0.27), -0.7, 0.0058);
  // The flare and chaff box, black with its two dials.
  c.fill(u(-0.085), -0.62, 0.18, 0.185, '#17191b');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.screw(u(-0.085) + sx * 0.082, -0.62 + sy * 0.084, 0.003);
  for (const [t, z] of [['ИНТЕРВАЛ', -0.135], ['ЗАЛП ЛТЦ', -0.04]]) {
    c.text(t, u(z), -0.545, 0.008);
    for (let i = 0; i < 4; i++) c.text(String(i + 1), u(z) + Math.sin(i - 1.5) * 0.03, -0.588 + Math.cos(i - 1.5) * 0.027, 0.0065);
  }
  c.text('ДО ЛТЦ', u(-0.087), -0.525, 0.0065);
  for (let i = 0; i < 9; i++) c.fill(u(-0.087), -0.545 - i * 0.009, 0.008, 0.006, i < 6 ? '#3f8a3a' : '#2b3a2a');
  c.text('СБРОС', u(-0.135), -0.645, 0.0068);
  c.text('СТОП  КОНТР', u(-0.045), -0.645, 0.0065);
  p(0.02, 0.17, -0.6, -0.502, 'СРО · КД');
  c.plate('СТИРАН  БЕДСТВ', u(0.065), -0.545, 0.0055);
  c.plate('ЗАПАСН', u(0.135), -0.545, 0.0055);
  p(0.02, 0.17, -0.722, -0.604, null, '#80a2a2');
  c.text('ОТВЕТ СО', u(0.06), -0.622, 0.008);
  ['УВД-М', 'П-35', 'БАН', 'РСП'].forEach((t, i) => c.text(t, u(0.095) + Math.sin(i - 1.5) * 0.04, -0.668 + Math.cos(i - 1.5) * 0.03, 0.0065));
  c.text('ЗНАК        КОНТР', u(0.095), -0.71, 0.0065);
  p(0.18, 0.35, -0.722, -0.502);
  for (const [z, t] of [[0.225, 'V ×10'], [0.3, 'V~']]) c.dial(u(z), -0.555, 0.028, { ticks: [240, 480, 24], labels: [[240, '0'], [320, '1'], [400, '2'], [480, '3']], title2: t, size: 0.24 });
  c.plate('КОНТРОЛЬ СЕТИ', u(0.265), -0.62, 0.0062);
  c.plate('ОТКЛ НАГРУЗКИ', u(0.265), -0.7, 0.0055);
}
function solidRight(solids) {
  for (let i = 0; i < 7; i++) wallToggle(solids, 1, -0.53 + i * 0.05, -0.59, 0x3a86d8);
  for (const z of [-0.135, -0.04]) wallKnob(solids, 1, z, -0.588, 0.015, 0x6b7276);
  for (const z of [-0.135, -0.06, -0.03]) wallKnob(solids, 1, z, -0.678, 0.01, 0xc4c9cc);
  solids.add(rounded(0.022, 0.06, 0.022, 0.004), 0xc0281e, [FACE - 0.01, -0.665, 0.0]);
  for (const z of [0.05, 0.08]) solids.add(bevel(0.022, 0.034, 0.018), 0xc0281e, [FACE - 0.01, -0.575, z]);
  wallKnob(solids, 1, 0.13, -0.572);
  wallKnob(solids, 1, 0.095, -0.668, 0.013);
  wallKnob(solids, 1, 0.055, -0.695, 0.007, 0xc4c9cc);
  for (const z of [-0.3, -0.265, -0.23]) solids.add(bevel(0.02, 0.042, 0.016), 0x1d2022, [FACE - 0.009, -0.668, z]);
  for (const z of [0.225, 0.3]) solids.add(new THREE.TorusGeometry(0.0295, 0.0028, 6, 24), 0x1c1f21, [FACE - 0.001, -0.555, z], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 3; i++) wallToggle(solids, 1, 0.23 + i * 0.035, -0.66, 0xe2d9a8);
}

function paintLeft(c, u, p) {
  p(-0.57, -0.47, -0.722, -0.502);
  c.plate('ЗАСЛОНКИ', u(-0.52), -0.53, 0.0062);
  c.dial(u(-0.52), -0.59, 0.026, { ticks: [225, 495, 27], labels: [[225, '0'], [315, '2'], [405, '4'], [495, '6']], size: 0.26 });
  // The throttles' positions, printed along a black strip.
  c.fill(u(-0.29), -0.522, 0.31, 0.022, BLACK);
  [['МИН·ПОЛНЫЙ', -0.41], ['МАКСИМАЛ', -0.33], ['МАЛЫЙ ГАЗ', -0.245], ['СТОП', -0.175]].forEach(([t, z]) => c.text(t, u(z), -0.522, 0.0085, INK, 0.07));
  p(-0.45, -0.13, -0.722, -0.54, null, '#688c90');
  for (let i = 0; i < 6; i++) c.fill(u(-0.29), -0.575 - i * 0.012, 0.27, 0.005, '#1b2426');
  c.plate('АРУ · СДУ', u(-0.29), -0.69, 0.0062);
  p(-0.11, 0.07, -0.722, -0.502, 'ВЕНТИЛЯЦИЯ КАБИНЫ');
  c.fill(u(-0.02), -0.6, 0.13, 0.045, '#47676b');
  c.text('ОТКР    ◄ ►    ЗАКР', u(-0.02), -0.6, 0.0085);
  c.plate('ОБДУВ ФОНАРЯ', u(-0.02), -0.68, 0.0062);
  p(0.09, 0.35, -0.722, -0.502, 'КИСЛОРОД', '#80a2a2');
  c.fill(u(0.15), -0.57, 0.07, 0.055, RED);
  c.text('АВАРИЙНО', u(0.15), -0.557, 0.009, INK, 0.062);
  c.text('ВЫКЛ', u(0.15), -0.585, 0.009);
  c.fill(u(0.26), -0.57, 0.06, 0.055, BLACK);
  c.text('100% O₂', u(0.26), -0.553, 0.0095);
  c.text('СМЕСЬ', u(0.26), -0.588, 0.0085);
  c.plate('ВЕНТИЛЯЦИЯ КОСТЮМА', u(0.22), -0.65, 0.0062);
  for (let i = 0; i < 5; i++) c.disc(u(0.14 + i * 0.035), -0.69, 0.007, BLACK);
}
function solidLeft(solids) {
  solids.add(new THREE.TorusGeometry(0.0275, 0.0028, 6, 24), 0x1c1f21, [-FACE + 0.001, -0.59, -0.52], [0, Math.PI / 2, 0]);
  wallToggle(solids, -1, 0.15, -0.572, 0xdfe3e4);
  wallToggle(solids, -1, 0.26, -0.572, 0xdfe3e4);
  wallKnob(solids, -1, -0.02, -0.645, 0.012);
  for (let i = 0; i < 5; i++) wallKnob(solids, -1, 0.14 + i * 0.035, -0.69, 0.007);
  for (const z of [-0.42, -0.16]) solids.add(bevel(0.016, 0.02, 0.05), 0xaab2b5, [-FACE + 0.006, -0.55, z]);
}

// Under each sill: the longeron ledge with its bolts, a wrapped cable bundle, a ribbed air hose
// and the clips that hold them.
function plumbing(solids, s) {
  // The ledge stands just proud of the painted wall (FACE): level with it, the two flicker.
  solids.add(block(0.012, 0.02, BACK - FRONT), 0x7d999e, [s * 0.4628, HIGH - 0.006, (FRONT + BACK) / 2]);
  const run = (x, y, wobble) => Array.from({ length: 9 }, (_, i) => [s * (x + (random() - 0.5) * wobble), y + (random() - 0.5) * wobble, -0.78 + i * 0.145]);
  hose(solids, run(0.453, -0.497, 0.008), 0.0065, 0x3d5a3c, 0, 48);
  hose(solids, run(0.458, -0.508, 0.006), 0.0035, 0x1b1d1e, 0, 48);
  if (s > 0) hose(solids, run(0.451, -0.49, 0.004), 0.0025, 0xcfc9b4, 0, 40);
  for (let z = -0.54; z < 0.36; z += 0.19) solids.add(bevel(0.014, 0.026, 0.016), 0xb9c0c2, [s * 0.453, -0.5, z]);
  for (let z = -0.57; z < 0.36; z += 0.075) solids.add(cylinder(0.004, 0.0046, 0.006, 8), 0xc4cacc, [s * 0.456, -0.489, z], [0, 0, Math.PI / 2]);
  hose(solids, [[s * 0.45, -0.52, -0.66], [s * 0.445, -0.6, -0.63], [s * 0.44, -0.69, -0.64], [s * 0.4, -0.72, -0.68], [s * 0.36, -0.78, -0.76]], 0.011, 0x2c2f30, 22);
}

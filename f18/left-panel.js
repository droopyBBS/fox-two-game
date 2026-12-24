// The Hornet's left vertical panel (the angled panel at the lower left): the landing gear handle
// area, flap, launch bar, light, anti-skid and arresting hook bypass switches, the selective jettison
// knob, the emergency/parking brake handle and the brake accumulator gauge. Positions inside the panel
// are estimates (layout-notes.md). The gear handle itself is cockpit/gear-lever.js, standing
// at RAMP.gearSpot: keep that spot clear.
import { COLOR, RAMP } from './panel-numbers.js';
import { rampSection, LENGTH } from './ramp-frame.js';
import { box, knob, flick, cylinder, block } from './panel-kit.js';
import { sheet, T, R, C, L } from './panel-faces.js';
import { dialFace } from './dial-faces.js';

const LEGEND = '#e8e8e0';

export function buildF18LeftPanel(solids, decals) {
  const s = rampSection(solids, decals, -1);
  const [gx, gy] = RAMP.gearSpot;
  s.decal(0.232, LENGTH - 0.01, sheet(0.232, LENGTH - 0.01, '#272b2f', [
    R(gx, gy - 0.005, 0.1, 0.085, '#1f2326'), T('LDG GEAR', gx, gy + 0.034, 0.0048), C(gx, gy, 0.027, '#3a4045', 0.002),
    T('DOWN LOCK REL', gx, gy - 0.0465, 0.0038),
    T('FLAP', -0.02, 0.087, 0.0045), T('AUTO HALF FULL', -0.02, 0.0455, 0.0032),
    T('LAUNCH BAR', -0.07, 0.087, 0.0042), T('RETR  EXTD', -0.07, 0.0455, 0.0032),
    T('LDG/TAXI LT', -0.07, 0.031, 0.0042), T('ANTI SKID', -0.02, 0.031, 0.0042), T('HOOK BYPASS', 0.03, 0.031, 0.0042),
    T('FIELD  CARRIER', 0.03, -0.0035, 0.0032),
    T('SEL JETT', 0.075, -0.0085, 0.0042), T('SAFE', 0.075, -0.0185, 0.0036), T('STORES', 0.075, -0.0715, 0.0036),
    T('EMERG', -0.085, -0.0455, 0.0042), T('PARK BRK', -0.085, -0.0535, 0.0042),
    T('BRAKE PRESS', -0.03, -0.0475, 0.0042), T('3', -0.03, -0.1, 0.0036), T('0', -0.0535, -0.0875, 0.0036),
    L(-0.07, -0.0635, 0.02, -0.0635, 0.0006, '#555b60'),
  ]), [0, 0, 0.0012], { density: 2600 });
  // Switches: launch bar, flap, light, anti-skid, hook bypass.
  for (const [x, y] of [[-0.07, 0.06], [-0.02, 0.06], [-0.07, 0.01], [-0.02, 0.01], [0.03, 0.01]]) flick(s, x, y, 0.0015);
  // The gear handle's release button, and the jettison knob with its JETT button.
  box(s, 0.014, 0.01, 0.01, COLOR.red, gx, gy - 0.034, 0.0015);
  knob(s, 0.075, -0.04, 0.012, 0.014, COLOR.knob, 0.6, 0.0015);
  box(s, 0.016, 0.012, 0.01, COLOR.red, 0.075, -0.06, 0.0015);
  // Emergency / parking brake: a red T handle on a shaft, and the accumulator gauge.
  s.add(cylinder(0.003, 0.003, 0.034, 8), COLOR.metal, [-0.085, -0.075, 0.017], [Math.PI / 2, 0, 0]);
  s.add(block(0.032, 0.008, 0.008), COLOR.red, [-0.085, -0.075, 0.036]);
  s.add(cylinder(0.021, 0.021, 0.008, 22), COLOR.bezel, [-0.03, -0.075, 0.005], [Math.PI / 2, 0, 0]);
  s.decal(0.034, 0.034, dialFace({ labels: ['0', '1', '2', '3'], from: -120, to: 120, needle: 0.8, red: 0.6, minor: 2 }), [-0.03, -0.075, 0.0095], { round: true, density: 2800 });
}

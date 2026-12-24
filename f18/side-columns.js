// The narrow panels outboard of the two DDIs. Left: the fire and master caution sockets (the live
// lights are in panel-knobs.js), master mode buttons, master arm and emergency jettison; under them
// the gear and flap lights with the jettison station buttons. Right: fire lights, IR cool, helmet
// sight and spin recovery switches.
import { BOX, COLOR, GEAR_LIGHTS as G } from './panel-numbers.js';
import { at, box, push, flick, guarded, printed, cylinder } from './panel-kit.js';
import { T, R } from './panel-faces.js';

const BASE = 0.004; // plates are this thick: things stand on them
const plate = (solids, decals, [x0, x1, y0, y1], items) => {
  const s = at(solids, decals, (x0 + x1) / 2, (y0 + y1) / 2);
  const w = x1 - x0, h = y1 - y0;
  printed(s, 0, 0, w, h, '#1b1d20', items, 3400);
  return { s, up: (worldY) => worldY - (y0 + y1) / 2 }; // a world height as a height on this plate
};
// Yellow and black warning stripes round a spot.
const hazard = (x, y, w, h) => (g, m) => {
  g.save();
  g.beginPath();
  g.rect(m.X(x - w / 2), m.Y(y + h / 2), w * m.k, h * m.k);
  g.clip();
  g.fillStyle = '#d8b21a';
  g.fillRect(m.X(x - w / 2), m.Y(y + h / 2), w * m.k, h * m.k);
  g.strokeStyle = '#111';
  g.lineWidth = 0.004 * m.k;
  for (let i = -w - h; i < w + h; i += 0.009) {
    g.beginPath(); g.moveTo(m.X(x + i), m.Y(y - h / 2)); g.lineTo(m.X(x + i + h), m.Y(y + h / 2)); g.stroke();
  }
  g.restore();
};

function left(solids, decals) {
  const mid = (BOX.leftColumn[2] + BOX.leftColumn[3]) / 2, y = (v) => v - mid;
  const { s, up } = plate(solids, decals, BOX.leftColumn, [
    R(0, y(-0.325), 0.04, 0.028, '#0e1012'), R(0, y(-0.357), 0.04, 0.023, '#0e1012'),
    T('A/A', 0.015, y(-0.387), 0.0045), T('A/G', 0.015, y(-0.41), 0.0045),
    T('MASTER', 0.016, y(-0.429), 0.0038), T('ARM', 0.016, y(-0.437), 0.0038), T('SAFE', 0.016, y(-0.446), 0.0034),
    hazard(0, y(-0.463), 0.05, 0.022), R(0, y(-0.463), 0.03, 0.009, '#111'), T('EMERG JETT', 0, y(-0.463), 0.0036),
  ]);
  for (const v of [-0.387, -0.41]) push(s, -0.01, up(v), 0.018, 0.016, COLOR.key, BASE);
  guarded(s, -0.012, up(-0.437), BASE);
}

function jettison(solids, decals) {
  const lamp = ([x, y]) => R(x, y, G.size[0], G.size[1], '#0c1e10');
  const spots = [['CTR', 0, -0.02], ['LI', -0.017, -0.031], ['RI', 0.017, -0.031], ['LO', -0.017, -0.046], ['RO', 0.017, -0.046]];
  const { s } = plate(solids, decals, BOX.jettison, [
    lamp(G.nose), lamp(G.left), lamp(G.right),
    R(-0.0165, 0.006, 0.0155, 0.01, '#201a0a'), R(0.0165, 0.006, 0.0155, 0.01, '#201a0a'),
    T('HALF', -0.0165, -0.003, 0.0034), T('FULL', 0.0165, -0.003, 0.0034), T('FLAPS', 0, 0.006, 0.0034),
    ...spots.map(([name, x, y]) => T(name, x, y + 0.0065, 0.0034)),
  ]);
  for (const [, x, y] of spots) push(s, x, y, 0.013, 0.008, COLOR.button, BASE);
}

function right(solids, decals) {
  const mid = (BOX.rightColumn[2] + BOX.rightColumn[3]) / 2, y = (v) => v - mid;
  const { s, up } = plate(solids, decals, BOX.rightColumn, [
    R(0, y(-0.325), 0.04, 0.028, '#0e1012'),
    R(0, y(-0.355), 0.036, 0.018, '#2a0f0c'), T('APU FIRE', 0, y(-0.355), 0.0042, '#a0625a'),
    T('IR COOL', 0, y(-0.373), 0.0042), T('ORIDE OFF', 0, y(-0.404), 0.0034),
    T('HMD', 0, y(-0.414), 0.0042),
    hazard(0, y(-0.454), 0.05, 0.036), R(0, y(-0.454), 0.026, 0.026, '#1b1d20'), T('SPIN', 0, y(-0.4425), 0.004),
  ]);
  flick(s, 0, up(-0.389), BASE);
  s.add(cylinder(0.0055, 0.0055, 0.012, 14), COLOR.knob, [0, up(-0.426), BASE + 0.006], [Math.PI / 2, 0, 0]);
  box(s, 0.018, 0.016, 0.012, COLOR.redLens, 0, up(-0.46), BASE);
}

export function buildSideColumns(solids, decals) {
  left(solids, decals);
  jettison(solids, decals);
  right(solids, decals);
}

// The three push-button displays of the Hornet: left and right DDI and the MPCD under the up-front
// control. Each is a black bezel with its top corners cut off, a dark glass, 20 light grey push
// buttons (5 per side) with tick marks between them, and its knobs: OFF/NIGHT/DAY top centre (live,
// panel-knobs.js), BRT and CONT in the bottom corners. The pictures on the glass are live meshes
// (glass.js, and ui/radar.js for the radar); nothing here stands in front of them.
import * as THREE from 'three';
import { COLOR, DDU, MPCD_BEZEL, OSB, SCREEN } from './panel-numbers.js';
import { at, box, push, knob } from './panel-kit.js';
import { sheet, T, R } from './panel-faces.js';

// A flat frame with cut corners and a square hole, standing `depth` proud of the face.
function bezel(s, [w, h], cy, depth) {
  const x = w / 2, t = cy + h / 2, b = cy - h / 2, big = 0.024, small = 0.008;
  const shape = new THREE.Shape();
  [[-x + big, t], [x - big, t], [x, t - big], [x, b + small], [x - small, b], [-x + small, b], [-x, b + small], [-x, t - big]]
    .forEach(([px, py], i) => (i ? shape.lineTo(px, py) : shape.moveTo(px, py)));
  const a = DDU.active / 2 + 0.001;
  shape.holes.push(new THREE.Path([new THREE.Vector2(-a, -a), new THREE.Vector2(-a, a), new THREE.Vector2(a, a), new THREE.Vector2(a, -a)]));
  s.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), COLOR.bezel, [0, 0, 0]);
}

function buttons(s, top, edge) {
  for (let i = -2; i <= 2; i++) {
    for (const y of [top, -edge]) push(s, i * OSB, y, DDU.button + 0.002, DDU.button, undefined, DDU.depth - 0.002);
    for (const x of [-edge, edge]) push(s, x, i * OSB, DDU.button, DDU.button + 0.002, undefined, DDU.depth - 0.002);
  }
  // The little bars that separate one button from the next.
  for (let i = 0; i < 4; i++) {
    const p = (i - 1.5) * OSB;
    for (const y of [top, -edge]) box(s, 0.0012, 0.008, 0.001, COLOR.mark, p, y, DDU.depth);
    for (const x of [-edge, edge]) box(s, 0.008, 0.0012, 0.001, COLOR.mark, x, p, DDU.depth);
  }
}

const words = (s, x, y, w, text, size = 0.0042) =>
  s.decal(w, 0.006, sheet(w, 0.006, '#141517', [T(text, 0, 0, size, '#e4e4de')]), [x, y, DDU.depth + 0.0006], { density: 3600 });

function unit(solids, decals, { x, y, outer, drop, top, edge }) {
  const s = at(solids, decals, x, y);
  const a = DDU.active;
  bezel(s, outer, -drop, DDU.depth);
  s.decal(a + 0.002, a + 0.002, sheet(a, a, '#05080a', [R(0, 0, a, a, '#05080a')]), [0, 0, 0.003], { density: 500 });
  buttons(s, top, edge);
  return s;
}

export function buildDisplays(solids, decals) {
  for (const spot of [SCREEN.ddu.left, SCREEN.ddu.right]) {
    const s = unit(solids, decals, { x: spot.x, y: spot.y, outer: DDU.bezel, drop: DDU.drop, top: DDU.edge, edge: DDU.edge });
    words(s, -0.02, 0.0805, 0.022, 'NIGHT OFF');
    words(s, 0.018, 0.0805, 0.016, 'DAY');
    for (const [side, name] of [[-1, 'BRT'], [1, 'CONT']]) {
      knob(s, side * DDU.knobDX, DDU.knobY, DDU.knobR, 0.012, undefined, side * 0.7, DDU.depth);
      words(s, side * (DDU.knobDX - 0.015), DDU.knobY, 0.014, name);
    }
  }
  // MPCD: the same unit, with the heading and course switches (red caps) in the cut top corners.
  const m = SCREEN.mpcd;
  const s = unit(solids, decals, { x: m.x, y: m.y, outer: MPCD_BEZEL, drop: 0, top: 0.072, edge: 0.0715 });
  for (const side of [-1, 1]) {
    box(s, 0.022, 0.022, 0.01, COLOR.bezel, side * 0.075, 0.074, 0.006);
    s.add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 12), 0x8c2a22, [side * 0.075, 0.074, 0.022], [Math.PI / 2, 0, 0]);
  }
  words(s, -0.052, 0.082, 0.016, 'HDG');
  words(s, 0.052, 0.082, 0.016, 'CRS');
}

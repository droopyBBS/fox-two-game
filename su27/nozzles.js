// The two moving exhaust nozzles (rings of metal petals that open and close with the throttle) and
// the two afterburner flames behind them. Only the outside view can really see them.
// Same interface as the other jets': { group, update(power 0..100, dt) }.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SU27 } from '../config/su27-model.js';
import { createSolids } from '../cockpit/parts.js';
import { ring, skin } from './shapes.js';

const E = SU27.engine, N = E.nozzle, P = SU27.paint;
const PETALS = 18;

// How far open (0..1): wide at idle, nearly shut at full dry power, wide again in reheat.
const opening = (power) => (power <= 30 ? 0.8 - 0.7 * power / 30 : power <= 50 ? 0.1 : 0.5 + (power - 50) / 100);

function petals(radius) {
  const solids = createSolids();
  const step = (Math.PI * 2) / PETALS;
  for (let i = 0; i < PETALS; i++) {
    const edge = (z, r) => [0, 0.42, 0.84].map((f) => {
      const a = (i + f) * step, out = f === 0.42 ? 1.03 : 1;
      return [Math.sin(a) * r * out, Math.cos(a) * r * out, z];
    });
    solids.add(skin([edge(0, N.front), edge(N.length * 0.45, (N.front + radius) / 2), edge(N.length, radius)]), i % 2 ? P.nozzle : P.metal);
    const gap = (z, r) => [0.84, 1].map((f) => [Math.sin((i + f) * step) * r * 0.97, Math.cos((i + f) * step) * r * 0.97, z]);
    solids.add(skin([gap(0, N.front), gap(N.length, radius)]), P.scorched);
  }
  return solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })).geometry;
}

// A flame cone from the nozzle: [distance 0..1, radius, colour, opacity].
function flame(stops, order) {
  const position = [], color = [], index = [], c = new THREE.Color(), sides = 20;
  for (const [z, radius, hex, alpha] of stops) {
    c.set(hex);
    for (const [x, y] of ring([0, radius, radius, -radius], 0, 0, sides)) {
      position.push(x, y, z);
      color.push(c.r, c.g, c.b, alpha);
    }
  }
  for (let r = 0; r < stops.length - 1; r++) {
    for (let i = 0; i < sides; i++) {
      const a = r * (sides + 1) + i, b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 4));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
  }));
  mesh.renderOrder = order;
  return mesh;
}

export function createSu27Exhaust() {
  const nozzles = new THREE.Group(), flames = new THREE.Group();
  nozzles.position.y = flames.position.y = -COCKPIT.railDrop;
  // Built at a few openings and swapped: cheaper than reshaping every frame.
  const shapes = Array.from({ length: 9 }, (_, i) => petals(N.closed + (N.open - N.closed) * (i / 8)));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const outer = flame([[0, 0.45, 0x6f8fe8, 0.5], [0.2, 0.5, 0x8a6ad0, 0.35], [0.6, 0.32, 0x9a5080, 0.18], [1, 0.04, 0x60304a, 0]], 3);
  const core = flame([[0, 0.34, 0xffc060, 0.9], [0.14, 0.3, 0xff8420, 0.8], [0.45, 0.18, 0xe05010, 0.45], [0.8, 0.04, 0x902808, 0]], 4);
  const mouth = flame([[0, 0.4, 0xff9a30, 0.95], [0.001, 0.01, 0xfff4da, 1]], 4);
  const both = [-1, 1].map((side) => {
    const nozzle = new THREE.Mesh(shapes[8], material);
    nozzle.position.set(side * E.x, N.y, N.z);
    nozzles.add(nozzle);
    const plume = new THREE.Group();
    plume.position.set(side * E.x, N.y, N.z + N.length);
    const parts = { outer: outer.clone(), core: core.clone(), mouth: mouth.clone() };
    parts.mouth.position.z = -0.3;
    plume.add(parts.outer, parts.core, parts.mouth);
    flames.add(plume);
    return { nozzle, plume, parts };
  });

  let open = opening(0), time = 0;
  const nozzle = {
    group: nozzles,
    update(power, dt) {
      open += THREE.MathUtils.clamp(opening(power) - open, -2 * dt, 2 * dt);
      const shape = shapes[Math.round(THREE.MathUtils.clamp(open, 0, 1) * 8)];
      for (const b of both) b.nozzle.geometry = shape;
    },
  };
  const fire = {
    group: flames,
    update(power, dt) {
      const wet = THREE.MathUtils.clamp((power - 50) / 50, 0, 1);
      flames.visible = wet > 0.02;
      if (!flames.visible) return;
      time += dt;
      both.forEach(({ parts }, i) => {
        const flicker = 1 + 0.05 * Math.sin(time * 71 + i * 2) + 0.04 * Math.sin(time * 43 + i);
        const length = (2.4 + 5 * wet) * flicker;
        parts.outer.scale.set(flicker, flicker, length);
        parts.core.scale.set(1, 1, length * 0.9);
      });
    },
  };
  nozzle.update(0, 0);
  fire.update(0, 0);
  return { nozzle, flame: fire };
}

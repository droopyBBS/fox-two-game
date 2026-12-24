// The two rows of director lights under the belly: left row up/down (D in front, U behind), right
// row forward/aft (F in front, A behind). The light moves towards the letter to move to.
// All lamps are one mesh; lighting one means repainting its points.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TANKER_MODEL as M } from '../config/tanker-model.js';
import { solid, loft } from './tanker-geo.js';
import { createBillboards } from './billboards.js';

const D = M.director;

// Letter strokes on a 2 by 3 grid: [x1, y1, x2, y2], x -1..1, y -1.5 (back) .. 1.5 (front).
const LETTERS = {
  D: [[-1, -1.5, -1, 1.5], [-1, 1.5, 0.3, 1.5], [0.3, 1.5, 1, 0.7], [1, 0.7, 1, -0.7], [1, -0.7, 0.3, -1.5], [0.3, -1.5, -1, -1.5]],
  U: [[-1, 1.5, -1, -1.5], [-1, -1.5, 1, -1.5], [1, -1.5, 1, 1.5]],
  F: [[-1, -1.5, -1, 1.5], [-1, 1.5, 1, 1.5], [-1, 0.1, 0.6, 0.1]],
  A: [[-1, -1.5, 0, 1.5], [0, 1.5, 1, -1.5], [-0.55, -0.4, 0.55, -0.4]],
};

// Flat shapes in a lamp's own plane: x across, y towards the nose.
function flat(points) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(shape);
}
function letter(name) {
  return mergeGeometries(LETTERS[name].map(([x1, y1, x2, y2]) => {
    const s = 0.42, long = Math.hypot(x2 - x1, y2 - y1) * s + 0.14;
    const g = new THREE.PlaneGeometry(long, 0.19);
    g.rotateZ(Math.atan2(y2 - y1, x2 - x1));
    g.translate(((x1 + x2) / 2) * s, ((y1 + y2) / 2) * s, 0);
    return g;
  }));
}
const block = (w, h) => new THREE.PlaneGeometry(w, h);
const arrow = (way) => flat(way > 0
  ? [[-0.48, -0.55], [0.48, -0.55], [0, 0.55]]
  : [[0.48, 0.55], [-0.48, 0.55], [0, -0.55]]);

// Front to back: the letter, red, the arrow, two bars, the arrow, red, the letter.
function rowOf(front, back) {
  return [
    { id: 'frontLetter', long: 1.5, make: () => letter(front), kind: 'letter' },
    { id: 'frontRed', long: 1.0, make: () => block(0.8, 0.8), kind: 'red' },
    { id: 'frontArrow', long: 1.2, make: () => arrow(1), kind: 'green' },
    { id: 'frontBar', long: 0.55, make: () => block(0.96, 0.45), kind: 'green' },
    { id: 'backBar', long: 0.55, make: () => block(0.96, 0.45), kind: 'green' },
    { id: 'backArrow', long: 1.2, make: () => arrow(-1), kind: 'green' },
    { id: 'backRed', long: 1.0, make: () => block(0.8, 0.8), kind: 'red' },
    { id: 'backLetter', long: 1.5, make: () => letter(back), kind: 'letter' },
  ];
}

export function buildDirector() {
  const lamps = [], housings = [], parts = [];
  const longest = D.back - D.front;
  for (const [side, row] of [[-1, rowOf('D', 'U')], [1, rowOf('F', 'A')]]) {
    const gap = (longest - row.reduce((n, s) => n + s.long, 0)) / (row.length - 1);
    let z = D.front;
    for (const step of row) {
      const mid = z + step.long / 2;
      z += step.long + gap;
      const g = step.make().toNonIndexed();
      g.deleteAttribute('uv');
      // Face down. Letters are upright to the pilot looking up from behind: their top is aft.
      g.rotateX(Math.PI / 2);
      // The arrows point the way to move on the belly, so they keep the nose as their top.
      if (step.kind !== 'letter') {
        g.scale(1, 1, -1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i += 3) { // mirroring turned the faces over: turn them back
          const a = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
          p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
          p.setXYZ(i + 2, ...a);
        }
      }
      g.scale(1.25, 1, 1);
      g.translate(side * D.x, D.y, mid);
      parts.push(g);
      lamps.push({ side, id: step.id, kind: step.kind, count: g.attributes.position.count, z: mid });
    }
    // The strip the lamps sit in: a black face, and a grey fairing up to the belly.
    const x = side * D.x, rings = [D.front - 0.5, D.front, D.back, D.back + 0.5].map((z, i) => {
      const half = i === 0 || i === 3 ? 0.4 : 0.72, low = D.y + 0.015, high = i === 0 || i === 3 ? D.y + 0.2 : -0.4;
      // The outer top corner goes up and in to the side of the fuselage.
      const [out, up] = i === 0 || i === 3 ? [D.side[0] - 0.1, high] : D.side;
      const inner = [x - side * half, high, z], outer = [side * out, up, z];
      const [a, b] = side < 0 ? [outer, inner] : [inner, outer];
      return [a, [x - half, low, z], [x + half, low, z], b];
    });
    housings.push(loft(rings, { hex: M.paint.grey }));
    housings.push(solid(new THREE.PlaneGeometry(1.36, longest + 0.1), M.paint.black,
      [x, D.y + 0.008, (D.front + D.back) / 2], [Math.PI / 2, 0, 0]));
  }
  const geometry = mergeGeometries(parts);
  const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
  geometry.setAttribute('color', colors);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));

  // A soft glow round each lit lamp, so they show from the receiver's flat angle and from far.
  const halos = createBillboards({ most: lamps.length, additive: true, lumpy: false });
  mesh.add(halos.mesh);

  const color = new THREE.Color();
  let shown = '';
  // Which lamps of a row light for v: above 0 the back half (U or A), below 0 the front half (D or F).
  function lit(v) {
    const size = Math.abs(v), way = size <= D.bars ? '' : v > 0 ? 'back' : 'front';
    const on = [];
    if (size <= D.near) on.push('frontBar', 'backBar');
    if (way) on.push(`${way}Arrow`);
    if (size > D.far) on.push(`${way}Red`, `${way}Letter`);
    return on;
  }
  // vertical +1: move up (towards U, at the back). foreAft +1: move forward (towards F, in front).
  // all: every lamp at once, whatever the correction (the breakaway flash).
  function set(vertical, foreAft, on, all = false) {
    halos.mesh.visible = on || all;
    const every = lamps.map((lamp) => lamp.id);
    const left = all ? every : on ? lit(vertical) : [], right = all ? every : on ? lit(-foreAft) : [];
    const key = `${left}|${right}`;
    if (key === shown) return;
    shown = key;
    let at = 0;
    halos.begin();
    for (const lamp of lamps) {
      const glows = (lamp.side < 0 ? left : right).includes(lamp.id);
      color.setHex(glows ? D[lamp.kind] : D.off[lamp.kind]);
      for (let i = 0; i < lamp.count; i++) colors.setXYZ(at++, color.r, color.g, color.b);
      // the sprite shader writes colours as they are, so hand it screen colours
      color.convertLinearToSRGB();
      if (glows) halos.add(lamp.side * D.x, D.y - 0.25, lamp.z, D.halo, color.r, color.g, color.b, 0.55);
    }
    colors.needsUpdate = true;
    halos.end();
  }
  shown = null;
  set(0, 0, false);
  return { mesh, housings, set };
}

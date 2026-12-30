// The enemy base, drawn: runway, taxiways and bare earth, the two shelters (or their rubble), the
// buildings, and the craters in the runway. In the world group. It only watches sim/enemy-base.js; the
// defences and every fire are ground-target-view.js's.
import * as THREE from 'three';
import { ENEMY_BASE as B } from '../config/enemy-base.js';
import { enemyBase } from '../sim/enemy-base.js';
import { enemyRunway } from '../sim/enemy-runway.js';
import { shelter, rubble, buildings } from './enemy-shelter-model.js';
import { grainMaterial } from './enemy-texture.js';

// Flat things on the ground, gathered into one mesh. Like the floor they write no depth, so they are
// drawn early, each later one over the last.
function flat(order) {
  const position = [], colour = [];
  const c = new THREE.Color();
  const tri = (hex, ...corners) => {
    c.set(hex);
    for (const [east, north] of corners) { position.push(east, 0, -north); colour.push(c.r, c.g, c.b); }
  };
  // Cut into pieces no longer than 100 m, or the haze comes out wrong near the ground.
  const rect = (hex, east0, east1, north0, north1) => {
    const n = Math.max(1, Math.ceil((north1 - north0) / 100)), e = Math.max(1, Math.ceil((east1 - east0) / 100));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < e; j++) {
        const a = north0 + ((north1 - north0) * i) / n, b = north0 + ((north1 - north0) * (i + 1)) / n;
        const l = east0 + ((east1 - east0) * j) / e, r = east0 + ((east1 - east0) * (j + 1)) / e;
        tri(hex, [l, a], [r, a], [r, b]);
        tri(hex, [l, a], [r, b], [l, b]);
      }
    }
  };
  // A ragged round patch.
  const patch = (hex, east, north, radius, sides = 18) => {
    const rim = (k) => {
      const a = (-k / sides) * Math.PI * 2, r = radius * (0.85 + 0.25 * Math.abs(Math.sin((k % sides) * 7.3 + north)));
      return [east + Math.sin(a) * r, north + Math.cos(a) * r];
    };
    for (let k = 0; k < sides; k++) tri(hex, [east, north], rim(k), rim(k + 1));
  };
  const mesh = () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    const out = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }));
    out.renderOrder = order;
    return out;
  };
  return { rect, patch, mesh };
}

function paving() {
  const { rect, patch, mesh } = flat(-0.9);
  const R = B.runway, T = B.taxi;
  const west = R.east - R.width / 2, east = R.east + R.width / 2;
  const south = R.north - R.length / 2, north = R.north + R.length / 2;
  const EARTH = 0xb29a70, ASPHALT = 0x56534d, TAXI = 0x77726a, PAINT = 0xd8d5c8, RUBBER = 0x3c3a36, APRON = 0x8b857a;
  rect(EARTH, west - 40, east + 40, south - 120, north + 90);                 // graded earth round the runway
  for (const d of [...B.defences]) patch(0xa68d66, d.east, d.north, 10);
  // Taxiways: from each door to the one running north, and that onto the runway.
  const half = T.width / 2;
  const norths = B.hangars.map((h) => h.north);
  for (const h of B.hangars) {
    patch(EARTH, h.east, h.north, 34);
    rect(APRON, T.east - half, h.east - B.kinds.shelter.length / 2 + 0.5, h.north - 11, h.north + 11);
  }
  rect(TAXI, T.east - half, T.east + half, Math.min(...norths), T.north + half);
  rect(TAXI, east, T.east - half, T.north - half, T.north + half);
  rect(ASPHALT, west, east, south, north);
  for (const x of [west + 1.5, east - 2.4]) rect(PAINT, x, x + 0.9, south + 10, north - 10);
  for (let n = south + 90; n < north - 90; n += 60) rect(PAINT, R.east - 0.5, R.east + 0.5, n, n + 30);
  for (const [end, way] of [[south, 1], [north, -1]]) {
    for (let k = -5; k <= 5; k++) {                                            // the bars at each end
      if (k) rect(PAINT, R.east + k * 3.6 - 1, R.east + k * 3.6 + 1, Math.min(end + way * 8, end + way * 38), Math.max(end + way * 8, end + way * 38));
    }
    for (const x of [-7, 7]) rect(RUBBER, R.east + x - 2.5, R.east + x + 2.5, Math.min(end + way * 150, end + way * 420), Math.max(end + way * 150, end + way * 420));
  }
  // The dirt road from the buildings.
  rect(0x8f7a57, T.east + half, 240, 60444, 60450);
  rect(0x8f7a57, T.east + half, 240, 59712, 59718);
  return mesh();
}

// One crater: scorch, a ring of thrown earth and a dark hole, with broken slabs tipped up round it.
function crater() {
  const group = new THREE.Group();
  const { patch, mesh } = flat(-0.85);
  const r = B.crater.radius;
  patch(0x2f2b26, 0, 0, r * 1.9);
  patch(0xa98d62, 0, 0.01, r * 1.15);
  patch(0x5b4630, 0, 0.02, r * 0.85);
  patch(0x241c14, 0, 0.03, r * 0.5);
  group.add(mesh());
  const stone = new THREE.MeshLambertMaterial({ color: 0x625e56 });
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.45, 2.4), stone, 9);
  const m = new THREE.Object3D();
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + (k % 3) * 0.2;
    m.position.set(Math.sin(a) * r, 0.5, Math.cos(a) * r);
    m.rotation.set(0.35 + (k % 2) * 0.25, a, 0, 'YXZ');
    m.scale.setScalar(0.6 + ((k * 7) % 5) * 0.13);
    m.updateMatrix();
    slabs.setMatrixAt(k, m.matrix);
  }
  group.add(slabs);
  return group;
}

export function createEnemyBaseView(world) {
  const group = new THREE.Group();
  const earthy = grainMaterial(); // earth and concrete, shared by all that stands here
  group.add(paving(), new THREE.Mesh(buildings(), earthy));

  const count = B.hangars.length;
  const whole = new THREE.InstancedMesh(shelter(), earthy, count);
  const heap = new THREE.InstancedMesh(rubble(), earthy, count);
  group.add(whole, heap);
  const at = new THREE.Object3D();
  let shown = '';
  // Shelter i is drawn whole or as rubble; the other one of the pair is shrunk to nothing.
  function place(downs) {
    B.hangars.forEach((h, i) => {
      at.position.set(h.east, 0, -h.north);
      at.rotation.y = (-h.heading * Math.PI) / 180;
      for (const [mesh, on] of [[whole, !downs[i]], [heap, downs[i]]]) {
        at.scale.setScalar(on ? 1 : 0);
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
      }
    });
    for (const mesh of [whole, heap]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.visible = downs.some((down) => down === (mesh === heap));
    }
  }

  const craters = [];
  world.add(group);

  // past: an earlier moment to show instead (ground-target-view.js), or nothing.
  function update(past) {
    const downs = B.hangars.map((h, i) => (past ? past.diedAt(enemyBase.hangarId(i)) !== null : enemyBase.hangarDown(i)));
    if (downs.join() !== shown) { shown = downs.join(); place(downs); }
    const holes = enemyRunway.craters();
    const wanted = past ? Math.min(past.craters(), holes.length) : holes.length;
    while (craters.length > wanted) group.remove(craters.pop());
    while (craters.length < wanted) {
      const hole = holes[craters.length], made = crater();
      made.position.set(hole.east, 0, -hole.north);
      group.add(made);
      craters.push(made);
    }
  }
  update();

  return { update };
}

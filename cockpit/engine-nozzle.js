// The exhaust nozzle at the back of the engine: 16 metal flaps hinged at the front, whose back
// ends open and close with the throttle. Only the outside view can really see it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COCKPIT } from '../config/cockpit.js';
import { PAINT, skin } from './exterior-shapes.js';

const FLAPS = 16;
const AXIS = -0.81;                  // height of the engine's centre line, before lowering
const FRONT = 9.175, BACK = 9.925;   // the hinge and the back edge, metres behind the eye
const HINGE_RADIUS = 0.5;
const CLOSED = 0.31, OPEN = 0.48;    // radius of the back edge
const SPEED = 1.2, LIGHT_SPEED = 5;  // share of the full travel per second (faster in afterburner)
const SEAL_LIFT = 0.008;             // the seals sit this far inside the flaps

// How far open (0..1) at each engine setting (0..100; above 50 is afterburner): wide at idle
// and with the engine off, nearly shut at full dry power, wide again in afterburner.
const SCHEDULE = [[0, 0.85], [15, 0.4], [30, 0.05], [50, 0], [55, 0.6], [100, 1]];

export function nozzleOpening(power) {
  const i = SCHEDULE.findIndex(([at]) => power <= at);
  if (i === 0) return SCHEDULE[0][1];
  if (i < 0) return SCHEDULE[SCHEDULE.length - 1][1];
  const [a, from] = SCHEDULE[i - 1], [b, to] = SCHEDULE[i];
  return from + (to - from) * (power - a) / (b - a);
}

// One strip of the cone, between two angles. lift keeps a strip just inside its neighbours.
function strip(from, to, radius, lift) {
  const edge = (z, r) => [from, to].map((a) => [Math.sin(a) * (r - lift), AXIS + Math.cos(a) * (r - lift), z]);
  return skin([edge(FRONT, HINGE_RADIUS), edge(BACK, radius)]);
}

const backRadius = (opening) => CLOSED + (OPEN - CLOSED) * opening;

// The wide flaps, and the narrow dark seals in the gaps between them.
function shapes(opening) {
  const radius = backRadius(opening);
  const step = (Math.PI * 2) / FLAPS;
  const list = [];
  for (let i = 0; i < FLAPS; i++) {
    const a = i * step;
    list.push([strip(a, a + step * 0.82, radius, 0), PAINT.nozzle]);
    list.push([strip(a + step * 0.82, a + step, radius, SEAL_LIFT), PAINT.dark]);
  }
  return list;
}

// For jets whose nozzle never moves (the other F-16s).
export function addFixedNozzle(solids) {
  for (const [geometry, color] of shapes(nozzleOpening(30))) solids.add(geometry, color);
}

export function createNozzle() {
  // All the flaps in one mesh. Each strip is 4 corners, the last 2 on the back edge.
  const parts = shapes(1).map(([geometry, color]) => {
    const c = new THREE.Color(color);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array(4).fill([c.r, c.g, c.b]).flat(), 3));
    return geometry;
  });
  const geometry = mergeGeometries(parts);
  geometry.computeBoundingSphere(); // taken wide open, so it covers every opening
  const position = geometry.attributes.position;
  const atBack = [];
  for (let i = 0; i < position.count; i++) {
    if (i % 4 >= 2) atBack.push([i, Math.atan2(position.getX(i), position.getY(i) - AXIS), Math.floor(i / 4) % 2 ? SEAL_LIFT : 0]);
  }
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
    vertexColors: true, side: THREE.DoubleSide, flatShading: true,
  }));
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // lowered with the rest of the outside
  group.add(mesh);

  let opening = nozzleOpening(0), drawn = -1;
  // power: engine setting 0..100.
  function update(power, dt) {
    const speed = power > 50 ? LIGHT_SPEED : SPEED; // out of the way of the flame quickly
    opening += THREE.MathUtils.clamp(nozzleOpening(power) - opening, -speed * dt, speed * dt);
    if (opening === drawn) return;
    drawn = opening;
    for (const [i, a, lift] of atBack) {
      const r = backRadius(opening) - lift;
      position.setXY(i, Math.sin(a) * r, AXIS + Math.cos(a) * r);
    }
    position.needsUpdate = true;
  }
  update(0, 0);

  return { group, update };
}

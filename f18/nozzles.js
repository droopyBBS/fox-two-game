// The two exhaust nozzles of the Hornet (flaps that open with the throttle) and the two
// afterburner flames behind them. Only the outside view can really see them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COCKPIT } from '../config/cockpit.js';
import { nozzleOpening } from '../cockpit/engine-nozzle.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin } from './shapes.js';

const N = F18.nozzle, CENTRES = [-F18.engineX, F18.engineX], AXIS = F18.engineY;
const SPEED = 1.2, LIGHT_SPEED = 5;    // share of the full travel per second (faster in afterburner)
const SEAL_LIFT = 0.008;               // the seals sit this far inside the flaps
const backRadius = (opening) => N.shut + (N.wide - N.shut) * opening;

// One strip of the cone between two angles, round the engine at cx.
function strip(cx, from, to, radius, lift) {
  const edge = (z, r) => [from, to].map((a) => [cx + Math.sin(a) * (r - lift), AXIS + Math.cos(a) * (r - lift), z]);
  return skin([edge(N.front, N.hinge), edge(N.back, radius)]);
}

// The wide flaps and the narrow dark seals between them, for both engines.
function shapes(opening) {
  const step = (Math.PI * 2) / N.flaps, list = [];
  for (const cx of CENTRES) {
    for (let i = 0; i < N.flaps; i++) {
      const a = i * step;
      list.push([strip(cx, a, a + step * 0.82, backRadius(opening), 0), PAINT.nozzle]);
      list.push([strip(cx, a + step * 0.82, a + step, backRadius(opening), SEAL_LIFT), PAINT.nozzleDark]);
    }
  }
  return list;
}

// For a jet whose nozzles never move.
export function addF18FixedNozzles(solids) {
  for (const [geometry, color] of shapes(nozzleOpening(30))) solids.add(geometry, color);
}

export function createF18Nozzles() {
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
    if (i % 4 < 2) continue;
    const cx = position.getX(i) > 0 ? F18.engineX : -F18.engineX;
    atBack.push([i, cx, Math.atan2(position.getX(i) - cx, position.getY(i) - AXIS), Math.floor(i / 4) % 2 ? SEAL_LIFT : 0]);
  }
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop; // lowered with the rest of the outside
  group.add(mesh);

  let opening = nozzleOpening(0), drawn = -1;
  // power: engine setting 0..100 (above 50 is afterburner).
  function update(power, dt) {
    const speed = power > 50 ? LIGHT_SPEED : SPEED;
    opening += THREE.MathUtils.clamp(nozzleOpening(power) - opening, -speed * dt, speed * dt);
    if (opening === drawn) return;
    drawn = opening;
    for (const [i, cx, a, lift] of atBack) {
      const r = backRadius(opening) - lift;
      position.setXY(i, cx + Math.sin(a) * r, AXIS + Math.cos(a) * r);
    }
    position.needsUpdate = true;
  }
  update(0, 0);
  return { group, update };
}

// A flame running back from z = 0 to z = 1. stops: [distance, radius, colour, opacity].
function plume(stops, order) {
  const sides = 20, position = [], color = [], index = [], c = new THREE.Color();
  for (const [z, radius, hex, opacity] of stops) {
    c.set(hex);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      position.push(Math.cos(a) * radius, Math.sin(a) * radius, z);
      color.push(c.r, c.g, c.b, opacity);
    }
  }
  for (let ring = 0; ring < stops.length - 1; ring++) {
    for (let i = 0; i < sides; i++) {
      const a = ring * (sides + 1) + i, b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 4));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }));
  mesh.renderOrder = order;
  return mesh;
}

export function createF18Afterburner() {
  const group = new THREE.Group();
  const k = F18.flame.radius / 0.4;
  const flames = CENTRES.map((cx) => {
    const one = new THREE.Group();
    one.position.set(cx, AXIS - COCKPIT.railDrop, N.back);
    const outer = plume([[0, 0.4 * k, 0x5a78d8, 0.55], [0.15, 0.46 * k, 0x6a58c0, 0.4], [0.5, 0.32 * k, 0x8a4a80, 0.2], [1, 0.05, 0x60304a, 0]], 3);
    const core = plume([[0, 0.3 * k, 0xffb050, 0.9], [0.12, 0.27 * k, 0xff7a18, 0.8], [0.4, 0.18 * k, 0xe0480c, 0.5], [0.75, 0.05, 0x902808, 0]], 4);
    const diamondShape = plume([[-1, 0.01, 0xffd890, 0], [0, 1, 0xfff0c0, 0.95], [1, 0.01, 0xffd890, 0]], 5);
    const diamonds = Array.from({ length: 4 }, () => diamondShape.clone());
    one.add(outer, core, ...diamonds);
    group.add(one);
    return { outer, core, diamonds };
  });

  let time = 0;
  // power: engine setting 0..100; above 50 is afterburner.
  function update(power, dt) {
    const wet = THREE.MathUtils.clamp((power - 50) / 50, 0, 1);
    group.visible = wet > 0.02;
    if (!group.visible) return;
    time += dt;
    flames.forEach(({ outer, core, diamonds }, e) => {
      const flicker = 1 + 0.05 * Math.sin(time * 71 + e * 2) + 0.04 * Math.sin(time * 43 + 1.7 + e);
      const length = (1.6 + (F18.flame.length - 1.6) * wet) * flicker;
      outer.scale.set(flicker, flicker, length);
      core.scale.set(1, 1, length * (0.95 + 0.05 * Math.sin(time * 97 + e)));
      diamonds.forEach((d, i) => {
        const size = (0.17 - i * 0.03) * (0.7 + 0.3 * wet) * flicker;
        d.position.z = 0.4 + i * (0.4 + 0.2 * wet);
        d.scale.set(size, size, size * 1.1);
        d.visible = i < 1 + Math.round(wet * 3);
      });
    });
  }
  update(0, 0);
  return { group, update };
}

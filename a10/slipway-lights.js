// The A-10's two night refuelling lights, both worked by the RCVR LT knob on the fuel panel: a lamp
// each side of the slipway in the nose, and a floodlight on the spine that lights the two engine
// nacelles. No real lights are added to the scene: what they light is a thin see-through skin over
// the nose and the nacelles, brightened more the nearer and the more squarely it faces the lamp.
// Outside paint only, so y is lowered by COCKPIT.railDrop like the rest of the jet.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { airRefuel } from '../sim/refuel-state.js';
import { createSolids, block } from '../cockpit/parts.js';
import { timeOfDay } from '../world/daylight.js';
import { darkness } from '../world/tanker-lights.js';
import { between } from './shapes.js';

const L = A10.rcvrLight;

// The height of the fuselage's upper skin at x, z.
function skinY(x, z) {
  const [, half, top, bottom, n] = between(A10.body, z);
  return (top + bottom) / 2 + (1 - Math.min(1, Math.abs(x) / half) ** n) ** (1 / n) * (top - bottom) / 2;
}

// A grid of rows x columns points, each with how brightly it is lit, as one mesh that only adds light.
function wash(rows, columns, point) {
  const places = [], colours = [], index = [];
  const tint = new THREE.Color(L.colour);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const { at, lit } = point(r / rows, c / columns);
      places.push(...at);
      colours.push(tint.r * lit, tint.g * lit, tint.b * lit);
      if (r < rows && c < columns) {
        const i = r * (columns + 1) + c, j = i + columns + 1;
        index.push(i, j, i + 1, i + 1, j, j + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  return geometry;
}

// The nose round the slipway, lit by the two lamps beside it.
function noseWash(lamps) {
  const slip = A10.slipway, P = L.pool;
  return wash(32, 24, (u, v) => {
    const z = slip.z + (u - 0.5) * P.length, x = (v - 0.5) * P.width;
    // Over the slot it rides just above the shut door.
    const onSlot = Math.abs(x) < slip.width / 2 + 0.015 && Math.abs(z - slip.z) < slip.length / 2 + 0.015;
    const y = skinY(x, z) + (onSlot ? 0.017 : 0.005);
    let lit = 0;
    for (const lamp of lamps) lit += Math.exp(-((Math.hypot(x - lamp.x, y - lamp.y, z - lamp.z) / P.reach) ** 2));
    const edge = Math.min(1, (0.5 - Math.abs(u - 0.5)) * 8, (0.5 - Math.abs(v - 0.5)) * 8);
    return { at: [x, y, z], lit: Math.min(1, lit) * P.power * Math.max(0, edge) };
  });
}

// One nacelle, lit from the floodlight.
function nacelleWash(side, from) {
  const e = A10.engine, rows = e.nacelle, x = side * e.x, F = L.flood;
  const toLamp = new THREE.Vector3(), normal = new THREE.Vector3();
  return wash(rows.length - 1, 48, (u, v) => {
    const i = Math.round(u * (rows.length - 1));
    const [z, radius] = rows[i];
    const [za, ra] = rows[Math.max(0, i - 1)], [zb, rb] = rows[Math.min(rows.length - 1, i + 1)];
    const a = v * Math.PI * 2, sin = Math.sin(a), cos = Math.cos(a);
    const at = [x + sin * (radius + 0.006), e.y + cos * (radius + 0.006), z];
    normal.set(sin, cos, -(rb - ra) / (zb - za)).normalize();
    toLamp.set(from.x - at[0], from.y - at[1], from.z - at[2]);
    const far = toLamp.length();
    const facing = normal.dot(toLamp.divideScalar(far));
    const lit = Math.max(0, facing + F.wrap) / (1 + F.wrap) / (1 + (far / F.reach) ** 2);
    return { at, lit: lit * F.power };
  });
}

export function createA10SlipwayLights(material) {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const slip = A10.slipway;
  const housings = createSolids();
  const lensGlow = new THREE.MeshBasicMaterial({ fog: false });
  const lens = (geometry, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, lensGlow);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };

  // A small lamp each side of the slipway, facing in.
  const lamps = [-1, 1].map((side) => {
    const x = side * (slip.width / 2 + L.lampOut), y = skinY(x, slip.z);
    housings.add(block(0.03, 0.016, 0.085), A10.paint.dark, [x, y + 0.006, slip.z], [-0.3, 0, 0]);
    lens(new THREE.BoxGeometry(0.012, 0.012, 0.065).rotateX(-0.3), x - side * 0.012, y + 0.012, slip.z);
    return new THREE.Vector3(x - side * 0.02, y + 0.05, slip.z);
  });

  // The floodlight on the spine, its glass facing aft.
  const fz = L.flood.z, fy = between(A10.body, fz)[2];
  housings.add(block(0.14, 0.09, 0.12), A10.paint.dark, [0, fy + 0.04, fz]);
  lens(new THREE.BoxGeometry(0.11, 0.06, 0.008), 0, fy + 0.045, fz + 0.064);
  const from = new THREE.Vector3(0, fy + 0.05, fz + 0.07);
  group.add(housings.mesh(material));

  const light = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const washes = [noseWash(lamps), nacelleWash(-1, from), nacelleWash(1, from)].map((geometry) => new THREE.Mesh(geometry, light));
  group.add(...washes);

  function update(powered) {
    const level = powered ? L.levels[airRefuel.lightKnob() % L.levels.length] : 0;
    const dark = darkness(timeOfDay.hour);
    // Off: dull glass. On: by day the lamps only show faintly, and light nothing you could see.
    if (level) lensGlow.color.setHex(L.colour).multiplyScalar(level * (L.lensDay + (1 - L.lensDay) * dark));
    else lensGlow.color.setHex(L.glassOff);
    light.color.setScalar(level * dark);
    for (const mesh of washes) mesh.visible = level * dark > 0.01;
  }
  update(false);

  return { group, update };
}

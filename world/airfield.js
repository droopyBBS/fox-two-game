// The hangars, apron and taxiway, drawn from config/airfield.js. North is -z, east is +x.
// Hangars are numbered 1 to 4 from south to north.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAVEMENT, LINES, HANGAR } from '../config/airfield.js';
import { createSurface } from './surface.js';
import { addShell } from './hangar-shell.js';
import { addFittings, BEAMS, LAMPS } from './hangar-fittings.js';
import { DIGITS } from './hangar-digits.js';
import { corrugation, stripes, epoxy } from './hangar-textures.js';

// Flat on the ground, like the runway: no depth write, drawn after the floor, so it cannot flicker.
function flat(rectangles, look, order) {
  const pieces = rectangles.map(([south, north, west, east]) => new THREE.PlaneGeometry(east - west, north - south)
    .rotateX(-Math.PI / 2)
    .translate((west + east) / 2, 0, -(south + north) / 2));
  const mesh = new THREE.Mesh(mergeGeometries(pieces),
    new THREE.MeshLambertMaterial({ ...look, depthWrite: false }));
  mesh.renderOrder = order;
  return mesh;
}

// The number painted on a hangar floor, read on the way in (top of the digit to the east).
function floorNumber(middle, number) {
  const cell = 0.6, west = HANGAR.front + 3, centre = middle - 5;
  return DIGITS[number].map(([left, right, bottom, top]) => [
    centre - (right - 1.5) * cell, centre - (left - 1.5) * cell, west + bottom * cell, west + top * cell,
  ]);
}

function hangars() {
  const surfaces = { outside: createSurface(), inside: createSurface(), stripe: createSurface(), paint: createSurface() };
  HANGAR.north.forEach((middle, i) => {
    addShell(surfaces, middle);
    addFittings(surfaces, middle, i + 1);
  });
  const sheet = (depth) => ({ map: corrugation(depth), vertexColors: true });
  return [
    surfaces.outside.mesh(new THREE.MeshLambertMaterial(sheet(1))),
    surfaces.inside.mesh(new THREE.MeshBasicMaterial(sheet(0.3))),
    surfaces.stripe.mesh(new THREE.MeshBasicMaterial({ map: stripes(), color: 0xd0d0d0 })),
    // Pulled toward the eye a little, so numbers and trim do not flicker against the walls.
    surfaces.paint.mesh(new THREE.MeshBasicMaterial({
      vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    })),
  ];
}

export function createAirfield() {
  const group = new THREE.Group();
  const isHangarFloor = (p) => p[2] >= HANGAR.front;
  // Where the lamps are, as seen on the floor picture.
  const pools = BEAMS.flatMap((along) => LAMPS.map((across) => [along / HANGAR.depth, 0.5 + across / HANGAR.width]));
  group.add(
    flat(PAVEMENT.filter((p) => !isHangarFloor(p)), { color: 0x55585b }, -0.96), // under the runway, so the runway covers the join
    flat(PAVEMENT.filter(isHangarFloor), { map: epoxy(pools) }, -0.955),
    flat(LINES, { color: 0xd8b332 }, -0.95),
    flat(HANGAR.north.flatMap((middle, i) => floorNumber(middle, i + 1)), { color: 0xd8b332 }, -0.93),
    ...hangars(),
  );
  return group;
}

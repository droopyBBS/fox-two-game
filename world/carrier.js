// The aircraft carrier (drawn like the USS Gerald R. Ford): hull, flight deck with its markings, the arresting wires and the island.
// This file puts the parts together; the parts are carrier-deck*.js, carrier-wires.js, carrier-hull*.js and carrier-island*.js.
// Drawn only where config/carrier.js puts it (the physics uses the same numbers).
// The sea is drawn without depth, so the hull starts exactly at the water and nothing hangs below it.
import * as THREE from 'three';
import { CARRIER } from '../config/carrier.js';
import { createIsland } from './carrier-island.js';
import { createHull, createGallery } from './carrier-hull.js';
import { createDeck } from './carrier-deck.js';
import { createWires } from './carrier-wires.js';
import { createStern } from './carrier-stern.js';

const { length, width } = CARRIER;
const SLAB = 1.2; // thickness of the flight deck

// A soft white patch of foam round the hull and a wake behind it, flat on the water.
function wash() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const fade = g.createRadialGradient(256, 256, 40, 256, 256, 256)  // centred in the squashed space: the fill below is scaled by a quarter;
  fade.addColorStop(0, 'rgba(235,245,243,0.3)');
  fade.addColorStop(0.5, 'rgba(235,245,243,0.12)');
  fade.addColorStop(1, 'rgba(235,245,243,0)');
  g.save();
  g.scale(1, 0.25);
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 512);
  g.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(length * 2.2, width * 1.3),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: true }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-length * 0.35, 0.05, 0); // mostly astern
  mesh.renderOrder = -0.9; // after the sea
  return mesh;
}

export function createCarrier() {
  const ship = new THREE.Group();
  ship.add(createHull(SLAB), createGallery(SLAB), createIsland(), wash());

  ship.add(createDeck(SLAB), createWires(), createStern());

  // The ship's own axes are forward (x), up (y) and starboard (z). With the bow to the west and
  // north being starboard, a half turn lines them up with the world's east (x) and north (-z).
  const group = new THREE.Group();
  group.name = 'carrier';
  group.add(ship);
  ship.rotation.y = Math.PI;
  group.position.set(CARRIER.east, 0, -CARRIER.north);
  return group;
}

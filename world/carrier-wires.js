// The three arresting wires lying across the angled landing area, where the physics catches the hook
// (LANDING.wires: metres along the strip from its start, square across it). Each is a dark cable raised
// a few centimetres on springy supports, with a housing at each end. One merged mesh. Looks only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARRIER, LANDING } from '../config/carrier.js';
import { STRIP, fromStrip } from '../sim/carrier.js';

const CABLE = { thick: 0.12, lift: 0.1 };     // metres: a real cable is about 3 cm, drawn thicker to be seen
const SUPPORT = { every: 4.5, long: 0.5, thick: 0.9, high: 0.22 };
const HOUSING = { long: 1.2, wide: 0.9, high: 0.4 };

// A box lying across the strip: `across` metres from the strip's middle, `up` above the deck. Colour baked in.
function piece(along, across, long, thick, high, up, color) {
  const g = new THREE.BoxGeometry(long, high, thick).toNonIndexed();   // long runs across the strip
  g.rotateY(Math.atan2(-STRIP.ry, STRIP.rx));                           // turn it square to the strip
  const p = fromStrip(along, across);
  g.translate(p.x, CARRIER.deckHeight + up + high / 2, p.y);
  const c = new THREE.Color(color), rgb = [];
  for (let i = 0; i < g.attributes.position.count; i++) rgb.push(c.r, c.g, c.b);
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.deleteAttribute('uv');
  return g;
}

export function createWires() {
  const parts = [], half = LANDING.width / 2 - 0.3;
  for (const along of LANDING.wires) {
    parts.push(piece(along, 0, 2 * half, CABLE.thick, CABLE.thick, CABLE.lift, 0x1d1e20));
    for (let across = -half + 2; across < half - 1; across += SUPPORT.every) parts.push(piece(along, across, SUPPORT.thick, SUPPORT.long, SUPPORT.high, 0, 0x34373a));
    for (const side of [-1, 1]) parts.push(piece(along, side * (half - HOUSING.long / 2), HOUSING.long, HOUSING.wide, HOUSING.high, 0, 0x2a2d30));
  }
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
}

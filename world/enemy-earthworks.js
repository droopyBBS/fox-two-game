// Bulldozed earth at the enemy base: a horseshoe bank round each defence, open at the back, and the
// earth heaped against the sides and back of each shelter. To look at only: nothing flies or shoots into
// it. Placed in the world's terms: x east, y up, z south.
import * as THREE from 'three';
import { paint } from './ground-target-models.js';

const SOIL = 0x97805a, CREST = 0xa89067, SPOIL = 0x86704c;
// How far out the bank runs (m, to its crest), how high, how wide at the foot.
const BANKS = { aaa: { radius: 6.6, height: 1.15, foot: 3 }, sam: { radius: 8.2, height: 1.35, foot: 3.4 }, manpad: { radius: 3.9, height: 0.8, foot: 2 } };
const OPEN = 0.62, STEPS = 22; // half the gap at the back (radians), pieces round the bank

// Triangles from rows of points: each row is one line along the bank, [x, y, z] each. Faces up and out.
export function strip(colour, one, two) {
  const points = [];
  for (let i = 0; i < one.length - 1; i++) {
    const [a, b, c, d] = [one[i], one[i + 1], two[i + 1], two[i]].map((p) => new THREE.Vector3(...p));
    points.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry().setFromPoints(points);
  g.computeVertexNormals();
  return paint(g, colour);
}

// The bank round a defence at (east, north), facing `heading` (radians); the gap is behind it.
function bank({ radius, height, foot }, east, north, heading) {
  const rows = [[], [], [], []]; // outer foot, outer crest, inner crest, inner foot
  for (let k = 0; k <= STEPS; k++) {
    const a = heading + Math.PI + OPEN + ((Math.PI * 2 - OPEN * 2) * k) / STEPS;
    const end = k === 0 || k === STEPS ? 0.15 : 1;          // the ends taper down
    const rough = 1 + 0.14 * Math.sin(k * 4.3 + north) + 0.08 * Math.sin(k * 9.1 + east);
    const at = (r, up) => [east + Math.sin(a) * r, up, -(north + Math.cos(a) * r)];
    rows[0].push(at(radius + foot * 0.6 * rough, 0));
    rows[1].push(at(radius + 0.3, height * rough * end));
    rows[2].push(at(radius - 0.3, height * rough * end));
    rows[3].push(at(radius - foot * 0.4, 0));
  }
  return [strip(SOIL, rows[1], rows[0]), strip(CREST, rows[2], rows[1]), strip(SPOIL, rows[3], rows[2])];
}

export const revetments = (defences, heading) => defences.flatMap((d) => bank(BANKS[d.kind], d.east, d.north, heading));

// The A-10's canopy: the fixed windscreen (windscreen.js) and behind it the one-piece bubble that
// opens, hinged at the back, with its front arch, side rails, aft fairing, yellow tabs and mirrors.
// Numbers: config/a10-canopy.js.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10_CANOPY as C } from '../config/a10-canopy.js';
import { createSolids, block } from '../cockpit/parts.js';
import { smooth } from '../cockpit/exterior-shapes.js';
import { skin } from './shapes.js';
import { arch, archPoint, band, rivets, outward, shift } from './canopy-shape.js';
import { glassMesh } from './canopy-glass.js';
import { createA10CanopyMirrors } from './canopy-mirrors.js';

export { createA10Windscreen } from './windscreen.js';

const shape = ([apex, base, half, top]) => ({ apex, base, half, top });

function frame(solids, rows) {
  // The front arch.
  const front = arch(shape(C.bubble[0]), -Math.PI / 2, Math.PI / 2, 30);
  band(solids, front, C.frontArch);
  rivets(solids, front.map((p) => shift(p, [0, 0.013, 0], 1)));

  // The side rails along the foot of the glass.
  const { height, thick } = C.rail;
  for (const edge of [0, 20]) {
    const s = edge ? 1 : -1;
    const line = [...rows.map((row) => row[edge]), [s * C.fairing[1][1], C.sill, C.fairing[1][0]]]
      .map((p) => shift(p, [0, height / 2, 0], 1));
    band(solids, line, { width: height, thick, across: () => [0, 1, 0], out: () => [s, 0, 0] });
    rivets(solids, line.map((p) => shift(p, [s, 0, 0], thick / 2 + 0.002)), 0.08);
  }

  // The metal fairing behind the glass, and the strap where they meet.
  const fairing = C.fairing.map(([z, half, top]) => arch({ apex: z, base: z, half, top }));
  solids.add(skin(fairing), C.paint);
  const [z, half, top] = C.fairing[0];
  const strap = arch({ apex: z, base: z, half: half + 0.004, top: top + 0.004 });
  band(solids, strap, { width: 0.05, thick: 0.012 });
  rivets(solids, strap.map((p) => shift(p, outward(p), 0.008)));

  // Yellow tabs low on the front arch, seen from the seat.
  for (const s of [-1, 1]) {
    const on = archPoint(shape(C.bubble[0]), s * 1.22);
    solids.add(block(0.016, 0.042, 0.014), C.yellow, shift(shift(on, outward(on), -0.018), [0, 0, 1], 0.018), [0, 0, -s * 0.3]);
  }
}

// The part that opens: same interface as the F-16's hood ({ group, set(open) }).
export function createA10Hood() {
  const hinge = new THREE.Vector3(0, C.hinge.y - COCKPIT.railDrop, C.hinge.z);
  const group = new THREE.Group();
  group.position.copy(hinge);
  const hood = new THREE.Group(); // back in cockpit coordinates
  hood.position.copy(hinge).negate();
  group.add(hood);

  const lowered = new THREE.Group(); // the outside's coordinates
  lowered.position.y = -COCKPIT.railDrop;
  hood.add(lowered);

  const rows = smooth(C.bubble, 4).map((r) => arch(shape(r)));
  const solids = createSolids();
  frame(solids, rows);
  lowered.add(
    solids.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    createA10CanopyMirrors(),
    glassMesh(skin(rows), C.bubbleGlass),
  );
  const set = (open) => { group.rotation.x = C.openAngle * open; };
  return { group, set };
}

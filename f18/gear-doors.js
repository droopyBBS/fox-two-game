// The Hornet's landing gear doors: two under the nose, and one inboard and one outboard of each
// main leg. Shut, they
// lie flush under the belly with a thin seam round them. Open, they hang down and show a pale bay
// (the skin has no hole in it: the bay is painted just under the skin, hidden by the shut door).
// Sizes are F18.doors in exterior-numbers.js.
import * as THREE from 'three';
import { createSolids } from '../cockpit/parts.js';
import { F18 } from './exterior-numbers.js';
import { PAINT, skin } from './shapes.js';
import { belly } from './loft.js';

const D = F18.doors;

// A piece of the underside from x0 to x1 and z0 to z1, dropped below the skin and measured from at.
function patch(x0, x1, z0, z1, drop, at = [0, 0]) {
  const zs = Array.from({ length: 9 }, (_, i) => z0 + (z1 - z0) * (i / 8));
  return skin(zs.map((z) => Array.from({ length: 9 }, (_, i) => {
    const x = x0 + (x1 - x0) * (i / 8);
    return [x - at[0], belly(x, z) - drop - at[1], z];
  })));
}

// The four strips of a frame: outside the rectangle (grow > 0) or just inside it (grow < 0).
function frame(solids, colour, x0, x1, z0, z1, grow, drop, at) {
  const w = Math.abs(grow), out = Math.max(grow, 0);
  const [a, b, c, d] = [x0 - out, x1 + out, z0 - out, z1 + out];
  solids.add(patch(a, a + w, c, d, drop, at), colour);
  solids.add(patch(b - w, b, c, d, drop, at), colour);
  solids.add(patch(a + w, b - w, c, c + w, drop, at), colour);
  solids.add(patch(a + w, b - w, d - w, d, drop, at), colour);
}

// material: the gear's own. Returns { parts, set(open) }, open from 0 (shut) to 1.
export function createF18GearDoors(material) {
  const bays = createSolids();
  const doors = [];
  for (const spec of [D.nose, D.main, D.outer]) {
    // The two nose doors share one bay; each main door has its own.
    const [inner, outer] = spec.x, [z0, z1] = spec.z;
    for (const [a, b] of spec === D.nose ? [[-outer, outer]] : [[-outer, -inner], [inner, outer]]) {
      bays.add(patch(a, b, z0, z1, D.bayDrop), D.bayColour);
      frame(bays, PAINT.line, a, b, z0, z1, D.seam, D.bayDrop);
      // Ribs and a pipe run, so the open bay reads as a wheel well and not a painted square.
      for (const k of [0.22, 0.48, 0.74]) bays.add(patch(a + 0.02, b - 0.02, z0 + (z1 - z0) * k, z0 + (z1 - z0) * k + 0.025, D.bayDrop + 0.003), PAINT.line);
      bays.add(patch(a + (b - a) * 0.3, a + (b - a) * 0.3 + 0.02, z0 + 0.05, z1 - 0.05, D.bayDrop + 0.005), PAINT.metal);
      bays.add(patch(a + (b - a) * 0.68, a + (b - a) * 0.68 + 0.035, z0 + 0.05, z1 - 0.2, D.bayDrop + 0.005), PAINT.mark);
    }
    for (const side of [-1, 1]) {
      const [x0, x1] = spec.x.map((v) => v * side).sort((a, b) => a - b);
      const hingeX = side * (spec.hinge === 'outer' ? spec.x[1] : spec.x[0]);
      const at = [hingeX, belly(hingeX, (z0 + z1) / 2) - D.drop];
      const solids = createSolids();
      solids.add(patch(x0, x1, z0, z1, D.drop, at), PAINT.belly);                 // outside
      const inside = D.drop - D.thick, lining = createSolids(); // the inner face, only drawn once open
      lining.add(patch(x0 + D.edge, x1 - D.edge, z0 + D.edge, z1 - D.edge, inside, at), D.inside);
      frame(lining, PAINT.red, x0, x1, z0, z1, -D.edge, inside, at);             // red edges, as on the Navy's jets
      const mesh = solids.mesh(material), inner = lining.mesh(material);
      mesh.add(inner); // it would show at the seams of a shut door
      mesh.position.set(at[0], at[1], 0);
      const away = Math.sign((x0 + x1) / 2 - hingeX); // which way the door reaches from its hinge
      doors.push({ mesh, inner, swing: -away * THREE.MathUtils.degToRad(spec.angle) });
    }
  }
  const parts = [bays.mesh(material), ...doors.map((d) => d.mesh)];
  // These stay on the jet when the legs tear off (world/wing-debris.js).
  for (const part of parts) part.userData.staysOnJet = true;

  function set(open) {
    for (const { mesh, inner, swing } of doors) {
      mesh.rotation.z = swing * open;
      inner.visible = open > 0;
    }
  }
  return { parts, set };
}

// The outside of the Su-27S at 1:1 size, from its own references (config/su27-model.js). The pilot's
// eye is the origin; z is metres behind it (negative is ahead).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids } from '../cockpit/parts.js';
import { buildSu27Body } from './body.js';
import { buildSu27Engines } from './engines.js';
import { buildSu27Wings } from './wings.js';
import { buildSu27Tail } from './tail.js';
import { createSu27Surfaces } from './surfaces.js';
import { camouflage } from './shapes.js';

// Returns the fixed outside, the two wings (each its own mesh, so it can come off), the moving
// surfaces, the paint, and `shell`: more solids can be added to it in the same lowered place
// before calling finish().
export function createSu27Exterior() {
  const body = createSolids();
  const wingSolids = { left: createSolids(), right: createSolids() };
  const lowered = new THREE.Matrix4().makeTranslation(0, -COCKPIT.railDrop, 0);
  const low = (solids) => ({ add: (g, color, position, rotation) => solids.add(g, color, position, rotation, lowered) });
  const shell = low(body);
  const movers = {};
  buildSu27Body(shell);
  buildSu27Engines(shell);
  buildSu27Wings(shell, { left: low(wingSolids.left), right: low(wingSolids.right) }, movers);
  buildSu27Tail(shell, movers);

  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  function finish() {
    const painted = (solids) => {
      const mesh = solids.mesh(paint);
      mesh.geometry = camouflage(mesh.geometry);
      return mesh;
    };
    const wings = { left: painted(wingSolids.left), right: painted(wingSolids.right) };
    const surfaces = createSu27Surfaces(movers, wings, paint);
    return { fixed: painted(body), wings, surfaces };
  }
  return { shell, raw: body, finish };
}

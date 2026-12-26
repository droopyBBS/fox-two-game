// The missiles, drawn, each one mesh (one draw call): the AIM-9X Sidewinder and AIM-120C AMRAAM
// with a painted skin (missile-us.js), the Su-27's with painted vertex colours (missile-model-ru.js).
// The nose points to -z, the middle of the body is the origin, so the same model hangs on a rail and
// flies. Sizes follow the real missiles. Built once per kind, then shared.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { usMissile } from './missile-us.js';
import { r73, r27r, r27et } from './missile-model-ru.js';
import { osa } from './missile-model-osa.js';
import { igla } from './missile-model-igla.js';

const BUILD = { r73, r27r, r27et, osa, igla };
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const shared = {};

// A new mesh of a missile kind (config/missile.js). The geometry is shared between copies.
export function buildMissile(type) {
  const us = usMissile(type);
  if (!us) shared[type] ??= mergeGeometries(BUILD[type]());
  const mesh = us ? new THREE.Mesh(us.geometry, us.material) : new THREE.Mesh(shared[type], material);
  mesh.frustumCulled = false;
  return mesh;
}

// The missiles, drawn: here the AIM-9X Sidewinder and the AIM-120C AMRAAM (the Su-27's are in
// missile-model-ru.js), each one mesh with
// painted vertex colours (one draw call). The nose points to -z, the middle of the body is the
// origin, so the same model hangs on a rail and flies. Sizes follow the real missiles; colours
// are a guess at the usual grey-white service paint. Built once per kind, then shared.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MISSILES } from '../config/missile.js';
import { PAINT, painted, turned, band, ogive, fourFins } from './missile-parts.js';
import { r73, r27r, r27et } from './missile-model-ru.js';

function aim9() {
  const L = MISSILES.aim9.length, R = MISSILES.aim9.width / 2, h = L / 2;
  const nose = -h;
  return [
    ogive(nose, nose + 0.3, R * 0.98, PAINT.dark, 0.004),            // the seeker dome
    band(nose + 0.3, nose + 0.33, R * 1.01, PAINT.steel),             // its ring
    band(nose + 0.33, nose + 1.0, R, PAINT.body),                      // guidance and control
    band(nose + 1.0, nose + 1.06, R * 1.012, PAINT.yellow),            // warhead band
    band(nose + 1.06, nose + 1.7, R, PAINT.body),                      // the fuze and warhead
    band(nose + 1.7, nose + 1.75, R * 1.012, PAINT.brown),             // motor band
    band(nose + 1.75, L - 0.19 + nose, R, PAINT.body),                        // the rocket motor
    turned([[L - 0.19 + nose, R], [L - 0.1 + nose, R * 0.82], [L + nose, R * 0.62]], PAINT.nozzle), // the nozzle cone
    turned([[L + nose, R * 0.62], [L + nose - 0.03, R * 0.52]], PAINT.burnt),
    ...fourFins([nose + 0.58, nose + 0.78], [nose + 0.66, nose + 0.76], 0.12, 0.007, R, PAINT.fin),  // canards behind the dome
    ...fourFins([L + nose - 0.46, L + nose - 0.04], [L + nose - 0.2, L + nose - 0.04], 0.22, 0.01, R, PAINT.fin), // tail fins
    ...fourFins([nose + 1.45, nose + 2.35], [nose + 1.95, nose + 2.35], 0.045, 0.012, R, PAINT.fin2, 0), // the long strakes
    painted(new THREE.BoxGeometry(0.02, 0.03, 0.05).translate(0, R + 0.012, nose + 1.0), PAINT.steel), // hangers
    painted(new THREE.BoxGeometry(0.02, 0.03, 0.05).translate(0, R + 0.012, nose + 1.9), PAINT.steel),
  ];
}

function aim120() {
  const L = MISSILES.aim120.length, R = MISSILES.aim120.width / 2, h = L / 2;
  const nose = -h;
  return [
    ogive(nose, nose + 0.62, R, PAINT.radome, 0.008),                // the radome
    band(nose + 0.62, nose + 0.66, R * 1.01, PAINT.steel),
    band(nose + 0.66, nose + 1.25, R, PAINT.body),                   // seeker electronics
    band(nose + 1.25, nose + 1.3, R * 1.012, PAINT.yellow),
    band(nose + 1.3, nose + 2.0, R, PAINT.warm),                     // fuze and warhead
    band(nose + 2.0, nose + 2.05, R * 1.012, PAINT.brown),
    band(nose + 2.05, L - 0.12 + nose, R, PAINT.body),                      // the motor
    turned([[L - 0.12 + nose, R], [L - 0.04 + nose, R * 0.86], [L + nose, R * 0.7]], PAINT.nozzle),
    ...fourFins([nose + 1.95, nose + 2.5], [nose + 2.25, nose + 2.5], 0.19, 0.012, R, PAINT.fin, 0),   // the mid wings (in line with the rails)
    ...fourFins([L + nose - 0.34, L + nose - 0.04], [L + nose - 0.2, L + nose - 0.04], 0.2, 0.012, R, PAINT.fin2, 0), // tail control fins
    painted(new THREE.BoxGeometry(0.03, 0.05, 0.12).translate(0, R + 0.02, nose + 1.3), PAINT.steel), // rail lugs
    painted(new THREE.BoxGeometry(0.03, 0.05, 0.12).translate(0, R + 0.02, nose + 2.5), PAINT.steel),
  ];
}

const BUILD = { aim9, aim120, r73, r27r, r27et };
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const shared = {};

// A new mesh of a missile kind (config/missile.js). The geometry is shared between copies.
export function buildMissile(type) {
  shared[type] ??= mergeGeometries(BUILD[type]());
  const mesh = new THREE.Mesh(shared[type], material);
  mesh.frustumCulled = false;
  return mesh;
}

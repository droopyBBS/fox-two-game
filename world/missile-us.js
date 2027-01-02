// The shapes of the AIM-9X Sidewinder, AIM-120C AMRAAM and AGM-88C HARM, from photos of the real ones: each one
// merged mesh with one painted picture (missile-skin.js), so one draw call, as missile-model.js does
// for the others. Distances are in metres back from the nose tip; the nose points to -z and the
// middle of the body is the origin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MISSILES } from '../config/missile.js';
import { HARM } from '../config/harm.js';
import { SKIN, PATCH, SWATCH, paintSkin } from './missile-skin.js';

const SIDES = 24;

function kit(L, R) {
  const flat = (g) => (g.index ? g.toNonIndexed() : g);
  const lathe = (points) => {
    const g = new THREE.LatheGeometry(points.map(([d, r]) => new THREE.Vector2(r, d - L / 2)), SIDES);
    g.rotateX(Math.PI / 2);
    return g;
  };
  // One flat colour from the swatches.
  const solid = (geometry, name) => {
    const g = flat(geometry), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (SWATCH[name] + 24) / SKIN.width, 1 - 448 / SKIN.height);
    return g;
  };
  // Painted skin: points [distance from the nose, radius].
  const skin = (points) => {
    const g = lathe(points), at = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const round = Math.min(0.998, Math.max(0.002, uv.getX(i)));
      uv.setXY(i, (at.getZ(i) + L / 2) / L, 1 - (round * SKIN.body) / SKIN.height);
    }
    return flat(g);
  };
  // A flat fin: outline [distance from the nose, height out from the skin], at `turn` round the body.
  const fin = (outline, thick, turn, patch) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([d, h]) => new THREE.Vector2(d, h))), { depth: thick, bevelEnabled: false });
    const from = Math.min(...outline.map((p) => p[0])), long = Math.max(...outline.map((p) => p[0])) - from;
    const tall = Math.max(...outline.map((p) => p[1]));
    const [px, py, w, h] = PATCH[patch];
    const at = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (px + ((at.getX(i) - from) / long) * w) / SKIN.width, 1 - (py + (1 - at.getY(i) / tall) * h) / SKIN.height);
    }
    g.translate(0, 0, -thick / 2);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
    g.translate(0, R * 0.93, -L / 2);
    g.rotateZ(turn);
    return flat(g);
  };
  // Four in an X, as they sit on the rail.
  const four = (outline, thick, patch) => [1, 3, 5, 7].map((k) => fin(outline, thick, (k * Math.PI) / 4, patch));
  // A box at distance d, its centre y above (or below) the axis.
  const block = (d, wide, tall, long, y, name) => solid(new THREE.BoxGeometry(wide, tall, long).translate(0, y, d - L / 2), name);
  // A rail hanger: a stem with a flat T on top.
  const hanger = (d) => [block(d, 0.022, 0.035, 0.05, R + 0.012, 'steel'), block(d, 0.05, 0.012, 0.085, R + 0.034, 'steel')];
  // The back end: the nozzle lip and the dark hole inside it.
  const nozzle = (wide, hole) => [
    solid(lathe([[L, wide], [L, hole]]), 'nozzle'),
    solid(lathe([[L, hole], [L - 0.05, hole * 0.72], [L - 0.13, hole * 0.4], [L - 0.13, 0]]), 'soot'),
  ];
  return { solid, lathe, skin, four, block, hanger, nozzle };
}

// A pointed radome (a tangent ogive): points from the tip back to `long`, where it is as wide as r.
function ogive(long, r, blunt) {
  const rho = (r * r + long * long) / (2 * r);
  return Array.from({ length: 13 }, (_, k) => {
    const d = long * (k / 12) ** 1.4;
    return [d, k ? Math.max(blunt, Math.sqrt(rho * rho - (long - d) ** 2) + r - rho) : blunt];
  });
}

function aim9(L, R) {
  const { lathe, solid, skin, four, block, hanger, nozzle } = kit(L, R);
  return [
    // The rounded seeker dome, the narrow front section, then the full width body.
    skin([[0, 0], [0.006, 0.022], [0.018, 0.035], [0.036, 0.044], [0.058, 0.047]]),
    skin([[0.058, 0.047], [0.085, 0.053], [0.30, 0.056], [0.34, R]]),
    skin([[0.34, R], [1.0, R], [2.0, R], [L - 0.1, R]]),
    skin([[L - 0.1, R], [L - 0.085, R * 0.9], [L, R * 0.84]]),
    ...nozzle(R * 0.84, R * 0.66),
    solid(lathe([[0.335, R * 1.02], [0.365, R * 1.02]]), 'steel'),
    ...four([[0.23, -0.004], [0.47, 0.115], [0.52, 0.115], [0.50, -0.004]], 0.009, 'front'),  // fixed canards
    ...four([[L - 0.40, 0], [L - 0.17, 0.165], [L - 0.04, 0.165], [L - 0.10, 0]], 0.009, 'tail'), // the small tail fins
    ...four([[L - 0.55, 0], [L - 0.40, 0.022], [L - 0.09, 0.022], [L - 0.05, 0]], 0.028, 'tail'), // their actuator fairings
    ...hanger(1.03), ...hanger(1.80), ...hanger(2.40),
    block(1.88, 0.026, 0.014, 1.75, -R - 0.004, 'paint'),                                       // the cable raceway underneath
  ];
}

function aim120(L, R) {
  const { lathe, solid, skin, four, block, hanger, nozzle } = kit(L, R);
  return [
    skin(ogive(0.52, R, 0.005)),
    solid(lathe([[0, 0], [0.006, 0.006], [0.022, 0.0085]]), 'steel'),                             // the metal tip
    skin([[0.52, R], [1.5, R], [2.5, R], [L - 0.09, R]]),
    skin([[L - 0.09, R], [L - 0.05, R * 0.94], [L, R * 0.82]]),
    ...nozzle(R * 0.82, R * 0.66),
    ...four([[1.66, 0], [1.93, 0.15], [2.03, 0.15], [2.03, 0]], 0.011, 'front'),                   // the fixed clipped wings
    ...four([[L - 0.36, 0], [L - 0.19, 0.155], [L - 0.085, 0.155], [L - 0.04, 0]], 0.01, 'tail'), // the control fins
    ...four([[L - 0.38, 0], [L - 0.36, 0.014], [L - 0.05, 0.014], [L - 0.03, 0]], 0.034, 'tail'), // their hinge blocks
    ...hanger(1.72), ...hanger(2.38), ...hanger(3.18),
    block(2.68, 0.034, 0.016, 1.25, -R - 0.004, 'paint'),                                          // the wiring harness cover
    block(L - 0.12, 0.055, 0.028, 0.17, -R - 0.006, 'paint'),                                      // the data link antenna at the back
    block(L - 0.03, 0.028, 0.014, 0.012, -R - 0.006, 'dark'),
  ];
}

function harm(L, R) {
  const { lathe, solid, skin, four, block, hanger, nozzle } = kit(L, R);
  const out = (outline) => outline.map(([d, h]) => [d, h - R * 0.93]); // the kit counts from the skin
  return [
    // The blunt-tipped radome, then the long nose curve into the full width body.
    skin([[0, 0], [0.008, 0.013], [0.03, 0.029], [0.11, 0.066], [0.205, 0.089]]),
    skin([[0.205, 0.089], [0.33, 0.107], [0.48, 0.120], [0.70, R]]),
    skin([[0.70, R], [1.6, R], [2.6, R], [L - 0.07, R]]),
    skin([[L - 0.07, R], [L - 0.06, R * 0.9], [L, R * 0.86]]),
    ...nozzle(R * 0.86, R * 0.68),
    solid(lathe([[0.202, 0.0905], [0.212, 0.092]]), 'steel'),                          // the radome's joint ring
    ...four(out(HARM.wing), 0.014, 'front'),                                           // the moving wings
    ...four(out(HARM.tail), 0.012, 'tail'),                                            // the fixed tail fins
    ...four([[1.80, 0.0], [1.82, 0.012], [2.03, 0.012], [2.05, 0.0]], 0.03, 'front'),  // the wing hubs
    ...hanger(2.20), ...hanger(3.20),
    block(2.65, 0.05, 0.022, 0.66, R + 0.006, 'paint'),                                // the strip between the hangers
    block(2.62, 0.028, 0.014, 2.3, -R - 0.004, 'paint'),                               // the cable cover underneath
  ];
}

const BUILD = { aim9, aim120, harm };
const shared = {};

// The mesh parts of 'aim9', 'aim120' or 'harm', built once: { geometry, material }. Null for the other kinds.
export function usMissile(type) {
  if (!BUILD[type]) return null;
  const size = type === 'harm' ? HARM : MISSILES[type];
  const L = size.length, R = size.width / 2;
  shared[type] ??= {
    geometry: mergeGeometries(BUILD[type](L, R)),
    material: new THREE.MeshPhongMaterial({ map: paintSkin(type, L, R), specular: 0x3d4144, shininess: 45, side: THREE.DoubleSide }),
  };
  return shared[type];
}

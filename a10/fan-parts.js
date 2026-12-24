// The shapes of the front of a TF34 engine, seen down the intake: the rounded lip and duct, the tan
// rub strip, 28 twisted fan blades, the domed spinner and its ring of eight bolts. Each builder
// returns [{ geometry, colour }] (flat shade patches, so they survive merging into one mesh), round
// the engine's own axis with the fan at z = 0; -z is forward. Used by a10/engines.js (fixed) and
// a10/fan.js (turning).
import * as THREE from 'three';
import { A10 } from '../config/a10-model.js';

const E = A10.engine, F = A10.fan, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
// A repeatable scatter of -1..1, so the metal is not all one shade.
const noise = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
// An sRGB colour as [r, g, b], scaled.
const rgb = (hex, k = 1) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((c) => Math.max(0, Math.min(255, c * k)));
const pack = ([r, g, b]) => (Math.round(r / 4) * 4 << 16) + (Math.round(g / 4) * 4 << 8) + Math.round(b / 4) * 4;

// Cut a curved surface at(u, v) into nu x nv patches, each with one colour. out(point) is roughly
// the way its front faces: it settles the normals and the winding.
function surface(groups, at, nu, nv, colour, out) {
  const H = 1e-4;
  const vertex = (u, v) => {
    const p = new THREE.Vector3(...at(u, v));
    const du = new THREE.Vector3(...at(u + H, v)).sub(new THREE.Vector3(...at(u - H, v)));
    const dv = new THREE.Vector3(...at(u, v + H)).sub(new THREE.Vector3(...at(u, v - H)));
    const n = du.cross(dv).normalize();
    if (n.lengthSq() < 0.5) n.copy(out(p)).normalize(); // at a point, like the spinner's tip
    else if (n.dot(out(p)) < 0) n.negate();
    return { p, n };
  };
  const face = new THREE.Vector3(), edge = new THREE.Vector3();
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const key = pack(colour((i + 0.5) / nu, (j + 0.5) / nv));
      if (!groups.has(key)) groups.set(key, { position: [], normal: [] });
      const g = groups.get(key);
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => vertex(a / nu, b / nv));
      for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
        face.subVectors(tri[1].p, tri[0].p).cross(edge.subVectors(tri[2].p, tri[0].p));
        if (face.lengthSq() < 1e-14) continue;
        if (face.dot(tri[0].n.clone().add(tri[1].n).add(tri[2].n)) < 0) tri.reverse();
        for (const { p, n } of tri) { g.position.push(p.x, p.y, p.z); g.normal.push(n.x, n.y, n.z); }
      }
    }
  }
}
const pieces = (groups) => [...groups].map(([colour, { position, normal }]) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return { geometry, colour };
});

// A body of revolution through rows of [z, radius, hex]; u runs along the rows, v round them.
// A smooth (Catmull-Rom) curve through column `c` of the rows, at x counted in rows.
function curve(rows, c, x) {
  const k = Math.max(0, Math.min(rows.length - 2, Math.floor(x))), t = x - k;
  const a = rows[Math.max(0, k - 1)][c], b = rows[k][c], d = rows[k + 1][c], e = rows[Math.min(rows.length - 1, k + 2)][c];
  return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
}
// Each step between two rows is cut into `fine` rings, so the shading runs smoothly, not in bands.
// round: the profile is a smooth curve through the rows (no creases); else straight between them.
function turned(groups, rows, sides, out, { mottle = 0, fine = 4, round = false } = {}) {
  for (let k = 0; k < rows.length - 1; k++) {
    const [z0, r0, c0] = rows[k], [z1, r1, c1] = rows[k + 1];
    const from = rgb(c0), to = rgb(c1);
    surface(groups, (u, v) => {
      const x = k + u, a = v * TAU;
      const r = round ? Math.max(0, curve(rows, 1, x)) : lerp(r0, r1, u);
      const z = round ? curve(rows, 0, x) : lerp(z0, z1, u);
      return [Math.sin(a) * r, Math.cos(a) * r, z];
    }, fine, sides, (u, v) => {
      // Slow uneven patches of grime, not a different shade on every facet.
      const shade = 1 + mottle * (Math.sin(v * TAU * 2 + k) + Math.sin(v * TAU * 5 + u * 3 + k * 2.3)) / 2;
      return from.map((c, i) => lerp(c, to[i], u) * shade);
    }, out);
  }
}
const inward = (p) => new THREE.Vector3(-p.x, -p.y, -0.15);
const outward = (p) => new THREE.Vector3(p.x, p.y, -0.6);

// The lip, the duct darkening towards the fan, the rub strip round the blade tips and the dark
// backing behind the fan. These do not turn.
export function ductPieces() {
  const groups = new Map();
  const lip = [[0, 0.66, 0x888f97], [-0.032, 0.65, 0x959ca3], [-0.048, 0.63, 0x9aa1a8], [-0.038, 0.608, 0x8c939a], [0, E.intake, 0x757c83]];
  turned(groups, lip.map(([z, r, c]) => [z - E.fanDepth, r, c]), 48,
    // Out from the middle of the lip's rounded section.
    (p) => p.clone().sub(p.clone().setZ(0).setLength(0.627).setZ(-E.fanDepth)), { round: true });
  turned(groups, [
    [-E.fanDepth, E.intake, 0x71787f], [-0.38, 0.576, 0x5a6066], [-0.31, 0.567, 0x454a50], [-0.23, 0.564, 0x34383d],
    [-0.16, 0.563, 0x272a2e], [-0.11, 0.562, 0x222427],
  ], 48, inward, { mottle: 0.03, round: true });
  turned(groups, [[-0.11, 0.562, 0x453a2f], [-0.096, 0.557, 0x584636], [0.02, 0.557, 0x362b22], [0.07, 0.558, 0x14130f]], 48, inward, { mottle: 0.08 });
  // The hub behind the blade roots, so no black ring shows round the spinner.
  turned(groups, [[0.058, 0.285, 0x2c2f31], [0.059, 0.2, 0x2c2f31]], 48, () => new THREE.Vector3(0, 0, -1), { fine: 1 });
  turned(groups, [[0.07, 0.558, 0x0e0f10], [0.14, 0.56, 0x08090a], [0.141, 0.001, 0x08090a]], 24, () => new THREE.Vector3(0, 0, -1));
  return pieces(groups);
}

// One blade: s runs from the root to the tip, t from the leading edge to the trailing edge.
const ROOT = 0.232, TIP = 0.551;
function bladePoint(k, s, t) {
  const r = lerp(ROOT, TIP, s);
  const stagger = lerp(34, 62, s) * Math.PI / 180;   // the twist: chord from the engine's axis
  const chord = lerp(0.102, 0.158, s ** 0.8);
  // The leading edge leads the way round (F.turn). F.lean sets which way the tips curve: as photographed.
  const angle = k / F.blades * TAU + F.lean * s * s + F.turn * (0.5 - t) * chord * Math.sin(stagger) / r;
  const z = (t - 0.5) * chord * Math.cos(stagger) - 0.007 * Math.sin(Math.PI * t);
  return [Math.cos(angle) * r, Math.sin(angle) * r, z];
}
// The blade's grey (sRGB), without its own scatter: the blur disc is painted from this too.
export function bladeShade(s, t) {
  const along = 0.66 + 0.38 * Math.min(1, s * 1.4);                     // darker down at the root
  const across = t < 0.14 ? 1.38 : lerp(1.12, 0.48, (t - 0.14) / 0.86); // worn bright edge, then shadow
  return rgb(0x57595a, along * across);
}
export function bladePieces() {
  const groups = new Map();
  for (let k = 0; k < F.blades; k++) {
    const own = 1 + 0.09 * noise(k);
    surface(groups, (s, t) => bladePoint(k, s, t), 9, 9,
      (s, t) => bladeShade(s, t).map((c) => c * own * (1 + 0.035 * noise(k * 71 + s * 97 + t * 13))),
      () => new THREE.Vector3(0, 0, -1));
  }
  return pieces(groups);
}

// The blunt grey spinner: [z, radius, hex] from its base to its nose.
const SPINNER = [
  [0.045, 0.25, 0x565a5e], [-0.045, 0.248, 0x74787c], [-0.11, 0.227, 0x85898d], [-0.168, 0.19, 0x8d9195],
  [-0.215, 0.146, 0x929699], [-0.224, 0.137, 0x74787c], [-0.233, 0.128, 0x969a9d], // the seam round the cap
  [-0.262, 0.096, 0x999da0], [-0.282, 0.054, 0x9b9fa2], [-0.29, 0, 0x9da1a4],
];
export function spinnerPieces() {
  const groups = new Map();
  turned(groups, SPINNER, 48, outward, { mottle: 0.025, fine: 3, round: true });
  return pieces(groups);
}

// The eight bolt recesses on the spinner's cap: a dark hole in a pale rim.
export function boltPieces() {
  const list = [];
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * TAU, r = 0.116;
    for (const [radius, z, colour] of [[0.0115, -0.253, 0xa9adb0], [0.007, -0.256, 0x26292c]]) {
      const geometry = new THREE.CylinderGeometry(radius, radius, 0.008, 10);
      geometry.rotateX(Math.PI / 2);
      geometry.translate(Math.sin(a) * r, Math.cos(a) * r, z);
      list.push({ geometry, colour });
    }
  }
  return list;
}

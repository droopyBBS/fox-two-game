// Shared building tools. Static shapes are merged so the whole cockpit draws in a few calls.
// Shadows are worked out once, here, and stored in the vertex colours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLORS = {
  grey: 0x656c73,    // cockpit grey
  panel: 0x34393e,   // instrument panels
  black: 0x131416,
  face: 0x6b747e,    // instrument panel faces
  bezel: 0x9aa2aa,   // raised surrounds of screens and gauges
  hood: 0x363b41,    // glareshield
  metal: 0x8a9096,
  olive: 0x4a4d36,   // harness
  fabric: 0x343a2e,  // seat cushions
  yellow: 0xd8b21a,
  red: 0xa8261c,
  paint: 0x8b949d,   // outside of the jet
  paintDark: 0x6c757f,
};

const v = new THREE.Vector3();
const n = new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;

export function rounded(w, h, d, radius = 0.008) {
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.1, h / 2.1, d / 2.1));
}
export const block = (w, h, d) => new THREE.BoxGeometry(w, h, d); // cheap, for small parts
export const cylinder = (top, bottom, height, sides = 12) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

// A round bar through a list of [x, y, z] points.
export function tube(points, radius, segments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, segments, radius, 8, false);
}

export function matrix(position = [0, 0, 0], rotation = [0, 0, 0]) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(1, 1, 1)
  );
}

// How much light reaches a point inside the cockpit: darker low down, under the
// glareshield, along the walls and on faces that point down.
function shadow(p, normal) {
  let light = clamp(0.5 + (p.y + 1.08) * 0.75, 0.42, 1);
  if (p.z < -0.6 && p.y > -0.42) light *= 0.55 + 0.45 * clamp((-0.3 - p.y) / 0.11, 0, 1);
  if (p.z < -0.75) light *= 0.55; // footwell
  if (Math.abs(p.x) > 0.4 && p.y < -0.43) light *= 0.75;
  if (normal.y < -0.4) light *= 0.6;
  else if (Math.abs(normal.x) > 0.7) light *= 0.82;
  return light;
}

function colourise(g, base, shade) {
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.fromBufferAttribute(g.attributes.normal, i);
    const light = shade ? shadow(v, n) : 1;
    colors.set([base.r * light, base.g * light, base.b * light], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// Collects coloured shapes. parent is an optional matrix for a whole tilted section.
export function createSolids({ shade = false } = {}) {
  const list = [];
  function add(geometry, color, position, rotation, parent) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.deleteAttribute('uv');
    g.clearGroups();
    g.applyMatrix4(matrix(position, rotation));
    if (parent) g.applyMatrix4(parent);
    colourise(g, new THREE.Color(color), shade);
    list.push(g);
  }
  function mesh(material = new THREE.MeshLambertMaterial({ vertexColors: true })) {
    return new THREE.Mesh(mergeGeometries(list), material);
  }
  return { add, mesh };
}

// One large canvas holding every label, dial and screen. Labels take light and shadow;
// screens and warning lights (glow) light themselves.
export function createDecals() {
  const width = 2048, tall = 4096;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = tall;
  const ctx = canvas.getContext('2d');
  const lit = [], glowing = new Map(); // glowing faces, by what powers them
  let x = 0, y = 0, row = 0;

  // w and h are in metres. draw(ctx, widthPx, heightPx) paints the face.
  function add(w, h, draw, position, rotation, { round = false, density = 2600, glow = false, parent } = {}) {
    const pw = Math.round(w * density), ph = Math.round(h * density);
    if (x + pw > width) { x = 0; y += row + 4; row = 0; }
    if (y + ph > tall) throw new Error('Cockpit decal canvas is full');
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, pw, ph);
    ctx.clip();
    draw(ctx, pw, ph);
    ctx.restore();

    const g = round ? new THREE.CircleGeometry(w / 2, 32) : new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + uv.getX(i) * pw) / width, 1 - (y + (1 - uv.getY(i)) * ph) / tall);
    }
    g.applyMatrix4(matrix(position, rotation));
    if (parent) g.applyMatrix4(parent);
    const flat = g.toNonIndexed();
    colourise(flat, new THREE.Color(0xffffff), !glow);
    if (!glow) lit.push(flat);
    else {
      const power = glow === true ? 'on' : glow;
      if (!glowing.has(power)) glowing.set(power, []);
      glowing.get(power).push(flat);
    }
    x += pw + 4;
    row = Math.max(row, ph);
  }
  function mesh() {
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const group = new THREE.Group();
    group.add(
      new THREE.Mesh(mergeGeometries(lit), new THREE.MeshLambertMaterial({ map, vertexColors: true, emissive: 0x303030, emissiveMap: map }))
    );
    group.userData.screens = {};
    for (const [power, list] of glowing) {
      const material = new THREE.MeshBasicMaterial({ map, vertexColors: true, color: 0xd8d8d8 });
      group.userData.screens[power] = material;
      group.add(new THREE.Mesh(mergeGeometries(list), material));
    }
    return group;
  }
  return { add, mesh };
}

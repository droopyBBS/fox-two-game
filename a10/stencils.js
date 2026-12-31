// The markings painted on the A-10's outside round the cockpit: the ejection seat warning, the rescue
// arrow, the pilot's and crew chief's names, the boarding marks, panel seams and screws. One mesh on
// one small picture, laid on the skin. Where they go: stencil-layout.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COCKPIT } from '../config/cockpit.js';
import { MARKS, SEAMS, SCREWS, LINE, STANDOFF, NAMES, skinX } from './stencil-layout.js';

const SIZE = [1024, 512];
// Each picture's place on the texture: [x, y, width, height] in pixels.
const CELLS = {
  names: [0, 0, 1024, 256],
  danger: [0, 264, 264, 240],
  rescueRight: [272, 264, 512, 80],
  rescueLeft: [272, 352, 512, 80],
  step: [272, 440, 144, 72],
  screw: [800, 264, 32, 32],
  seam: [848, 264, 32, 32],
};
const INK = '#14161a', PALE = '#d5d8da';
const SANS = 'Arial, Helvetica, sans-serif';

const text = (ctx, words, x, y, size, width, font = `bold ${size}px ${SANS}`) => {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(words, x, y, width);
};
const path = (ctx, points, fill) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) ctx.fill(); else ctx.stroke();
};

// The point of the arrow is on the right, or mirrored; the words always read left to right.
function rescue(ctx, w, h, left) {
  const x = (v) => (left ? w - v : v);
  ctx.lineWidth = 5;
  path(ctx, [[x(6), 10], [x(w - 48), 10], [x(w - 48), 3], [x(w - 4), h / 2], [x(w - 48), h - 3], [x(w - 48), h - 10], [x(6), h - 10]]);
  const from = left ? 48 : 12; // the words keep clear of the point
  text(ctx, 'RESCUE', from + 98, h / 2 + 2, 42, 176);
  text(ctx, 'MANUAL CANOPY', from + 320, h / 2 - 12, 25, 244);
  text(ctx, 'RELEASE HANDLE', from + 320, h / 2 + 15, 25, 244);
}

const DRAW = {
  danger(ctx, w, h) {
    path(ctx, [[36, 46], [w - 36, 46], [w / 2, h - 6]], true);
    text(ctx, 'DANGER', w / 2, 24, 32, 150);
    for (const [x, y, turn] of [[58, 150, 1], [w - 58, 150, -1]]) { // along the triangle's two sides
      ctx.save();
      ctx.translate(x - turn * 18, y + 8);
      ctx.rotate(turn * 1.03);
      text(ctx, 'DANGER', 0, 0, 30, 140);
      ctx.restore();
    }
    ctx.fillStyle = PALE;
    text(ctx, 'EJECTION', w / 2, 72, 30, 150);
    text(ctx, 'SEAT', w / 2, 106, 30, 90);
  },
  rescueRight: (ctx, w, h) => rescue(ctx, w, h, false),
  rescueLeft: (ctx, w, h) => rescue(ctx, w, h, true),
  names(ctx, w, h) {
    ctx.lineWidth = 7;
    path(ctx, [[150, 14], [w - 8, 14], [w - 72, h - 14], [150, h - 14]]);
    for (let i = 0; i < 6; i++) ctx.fillRect(20 + i * 14, 36 + i * 34, 118 - i * 14, 10); // speed stripes
    const script = (size) => `italic bold ${size}px Georgia, "Times New Roman", serif`;
    text(ctx, NAMES.pilot, 540, 76, 0, 700, script(84));
    text(ctx, NAMES.chief, 516, 180, 0, 660, script(76));
  },
  step(ctx, w, h) { // the boarding marks: a square on two legs, and a hook
    ctx.lineWidth = 9;
    ctx.fillRect(18, 4, 34, 32);
    ctx.beginPath();
    ctx.moveTo(12, h - 4); ctx.lineTo(35, 32); ctx.lineTo(58, h - 4);
    ctx.moveTo(98, 18); ctx.bezierCurveTo(102, -4, 138, 4, 130, 28); ctx.lineTo(100, h - 8); ctx.lineTo(138, h - 8);
    ctx.stroke();
  },
  screw(ctx, w) {
    const r = w / 2;
    for (const [radius, colour] of [[r - 2, '#4d535b'], [r - 7, '#9aa0a7']]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(r, r, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4d535b';
    ctx.fillRect(r - 7, r - 2, 14, 4);
    ctx.fillRect(r - 2, r - 7, 4, 14);
  },
  seam(ctx, w, h) {
    ctx.fillStyle = '#4b525a';
    ctx.fillRect(0, 0, w, h);
  },
};

let material = null; // one picture for every A-10
function paint() {
  if (material) return material;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = SIZE;
  const ctx = canvas.getContext('2d');
  for (const [name, [x, y, w, h]] of Object.entries(CELLS)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.fillStyle = ctx.strokeStyle = INK;
    DRAW[name](ctx, w, h);
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  material = new THREE.MeshLambertMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  return material;
}

// A patch of picture laid on side s: `at(u, v)` gives [z, y] for u to the reader's right and v up.
function patch(s, cell, at, across, up) {
  const [cx, cy, cw, ch] = CELLS[cell];
  const g = new THREE.PlaneGeometry(1, 1, across, up);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const [z, y] = at(u, v);
    p.setXYZ(i, s * (skinX(z, y) + STANDOFF), y, z);
    uv.setXY(i, (cx + u * cw) / SIZE[0], 1 - (cy + (1 - v) * ch) / SIZE[1]);
  }
  g.computeVertexNormals();
  return g;
}

const CUT = 0.028; // grid size that follows the skin's creases closely enough

// Returns one mesh, placed for the cockpit and the hangar jet alike (lowered with the outside).
export function createA10Stencils() {
  const list = [];
  for (const s of [-1, 1]) {
    const reading = -s; // which way along z is the reader's right
    const box = (cell, z, y, w, h) => list.push(patch(s, cell,
      (u, v) => [z + reading * (u - 0.5) * w, y + (v - 0.5) * h], Math.ceil(w / CUT), Math.ceil(h / CUT)));
    for (const m of MARKS) if (m.sides.includes(s)) box(m.cell, m.z, m.y, m.w, m.h);
    for (const [z0, y0, z1, y1] of SEAMS) {
      const flat = y0 === y1;
      box('seam', (z0 + z1) / 2, (y0 + y1) / 2, flat ? Math.abs(z1 - z0) + LINE : LINE, flat ? LINE : Math.abs(y1 - y0));
    }
    for (const [z0, y0, z1, y1] of SCREWS.rows) {
      const count = Math.max(1, Math.round(Math.hypot(z1 - z0, y1 - y0) / SCREWS.spacing));
      for (let i = 0; i <= count; i++) {
        const z = z0 + (z1 - z0) * i / count, y = y0 + (y1 - y0) * i / count, d = SCREWS.size;
        list.push(patch(s, 'screw', (u, v) => [z + reading * (u - 0.5) * d, y + (v - 0.5) * d], 1, 1));
      }
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(list), paint());
  mesh.position.y = -COCKPIT.railDrop;
  return mesh;
}

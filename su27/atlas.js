// The side consoles' and walls' own picture: a second, smaller sheet of painted faces (the shared
// one in cockpit/parts.js is full with the front panel). Same add() as that one, so sheet() in
// panel-kit.js paints on either. Shading is painted in; the faces are lit like the rest.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { matrix } from '../cockpit/parts.js';

export function createSu27Atlas(width = 2048, height = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const faces = [];
  let x = 0, y = 0, row = 0;

  // w and h in metres. draw(ctx, widthPx, heightPx) paints the face.
  function add(w, h, draw, position, rotation, { density = 2600 } = {}) {
    const pw = Math.round(w * density), ph = Math.round(h * density);
    if (x + pw > width) { x = 0; y += row + 2; row = 0; }
    if (y + ph > height || pw > width) throw new Error('Su-27 console atlas is full');
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, pw, ph);
    ctx.clip();
    draw(ctx, pw, ph);
    ctx.restore();
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * pw) / width, 1 - (y + (1 - uv.getY(i)) * ph) / height);
    g.applyMatrix4(matrix(position, rotation));
    faces.push(g);
    x += pw + 2;
    row = Math.max(row, ph);
  }
  function mesh() {
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map, color: 0xdadada, emissive: 0x363636, emissiveMap: map }));
  }
  return { add, mesh };
}

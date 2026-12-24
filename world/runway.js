// The runway: asphalt with edge and centre lines, and the markings at each end.
// It lies on the ground inside the world group, so it slides with everything else.
import * as THREE from 'three';
import { F16 } from '../config/f16.js';

const { south, north, halfWidth } = F16.runway;
const ASPHALT = '#3b3d40', PAINT = '#d9dcd8';
const DASH = 60; // metres from one centre line dash to the next

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Flat on the ground, like the floor: no depth write, drawn after it, so it cannot flicker.
function strip(texture, length, middle, order) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(halfWidth * 2, length),
    new THREE.MeshLambertMaterial({ map: texture, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = -middle; // north is -z
  mesh.renderOrder = order;
  return mesh;
}

export function createRunway() {
  const group = new THREE.Group();

  const road = paint(256, 512, (g, w, h) => {
    g.fillStyle = ASPHALT;
    g.fillRect(0, 0, w, h);
    g.fillStyle = PAINT;
    for (const x of [8, w - 16]) g.fillRect(x, 0, 8, h); // edges
    g.fillRect(w / 2 - 4, 0, 8, h / 2);                  // one dash
  });
  road.wrapT = THREE.RepeatWrapping;
  road.repeat.set(1, (north - south) / DASH);
  group.add(strip(road, north - south, (north + south) / 2, -0.9));

  // Threshold bars and the runway number, read as you arrive.
  const end = (number) => paint(512, 1024, (g, w, h) => {
    g.fillStyle = ASPHALT;
    g.fillRect(0, 0, w, h);
    g.fillStyle = PAINT;
    for (const x of [16, w - 32]) g.fillRect(x, 0, 16, h);
    for (let i = 0; i < 6; i++) {
      for (const x of [48 + i * 32, w - 64 - i * 32]) g.fillRect(x, h - 330, 16, 290);
    }
    g.font = 'bold 220px sans-serif';
    g.textAlign = 'center';
    g.fillText(number, w / 2, h - 440);
  });
  const LENGTH = 110;
  const near = strip(end('36'), LENGTH, south + LENGTH / 2, -0.8);
  const far = strip(end('18'), LENGTH, north - LENGTH / 2, -0.8);
  far.rotation.z = Math.PI;
  group.add(near, far);
  return group;
}

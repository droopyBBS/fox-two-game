// The grain of earth and weathered concrete at the enemy base: one small speckled picture, made by
// code, laid over the vertex colours of the shelters, earthworks and buildings.
import * as THREE from 'three';

const SIZE = 128, METRES = 7; // the picture repeats every this many metres

// Smooth noise that wraps round, `cells` blobs across the picture.
function noise(cells, seed) {
  const value = (x, y) => {
    const h = Math.sin(((x + cells) % cells) * 127.1 + ((y + cells) % cells) * 311.7 + seed) * 43758.5453;
    return h - Math.floor(h);
  };
  return (u, v) => {
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y);
    const a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
    return (value(i, j) * (1 - s) + value(i + 1, j) * s) * (1 - t) + (value(i, j + 1) * (1 - s) + value(i + 1, j + 1) * s) * t;
  };
}

function grain() {
  const layers = [[noise(4, 1), 0.45], [noise(13, 2), 0.3], [noise(64, 3), 0.25]];
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const n = layers.reduce((sum, [f, k]) => sum + f(x / SIZE, y / SIZE) * k, 0);
      const v = Math.round(255 * Math.min(1, Math.max(0, 0.86 + (n - 0.5) * 0.75)));
      data.set([v, v, v, 255], (y * SIZE + x) * 4);
    }
  }
  const map = new THREE.DataTexture(data, SIZE, SIZE);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export function grainMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain() });
  material.color.setScalar(1.15); // the picture darkens a little: give it back
  return material;
}

// Lays the picture on a merged, non-indexed geometry, each triangle flat from the side it faces most.
export function addGrain(geometry) {
  const p = geometry.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(c.sub(a));
    const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    const [u, v] = y >= x && y >= z ? [0, 2] : x >= z ? [2, 1] : [0, 1];
    // Counted from a whole repeat near the triangle: the base is 60 km out, too far for fine numbers.
    const u0 = Math.floor(p.getComponent(i, u) / METRES), v0 = Math.floor(p.getComponent(i, v) / METRES);
    for (let k = i; k < i + 3; k++) uv.set([p.getComponent(k, u) / METRES - u0, p.getComponent(k, v) / METRES - v0], k * 2);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

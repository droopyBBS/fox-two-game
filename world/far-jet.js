// A jet as drawn from far off: the near model's solid shapes with their corners pulled together on a
// coarse grid, so the outline and colours stay and the small detail goes. One mesh, one draw.
// Glass, and anything marked userData.nearOnly (the wheels), is left out.
import * as THREE from 'three';
import { FAR_JET } from '../config/far-jet.js';

const made = new WeakMap(); // the near model's first shape -> the plain one, so copies share it
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

function shapesOf(model) {
  model.updateMatrixWorld(true);
  const back = model.matrixWorld.clone().invert(), found = [];
  const walk = (o) => {
    if (o.userData.nearOnly) return;
    if (o.isMesh && !o.material.transparent) found.push({ mesh: o, at: back.clone().multiply(o.matrixWorld) });
    o.children.forEach(walk);
  };
  walk(model);
  return found;
}

function plain(shapes) {
  const cells = new Map(); // grid cell -> [sum x, sum y, sum z, how many]
  const faces = new Map(); // three cells -> { cells, colour, up }
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const { mesh, at } of shapes) {
    const g = mesh.geometry, p = g.attributes.position, colour = g.attributes.color, index = g.index;
    const count = index ? index.count : p.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const corners = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
      const keys = corners.map((n, k) => {
        v.fromBufferAttribute(p, n).applyMatrix4(at);
        [a, b, c][k].copy(v);
        const key = `${Math.round(v.x / FAR_JET.cell)},${Math.round(v.y / FAR_JET.cell)},${Math.round(v.z / FAR_JET.cell)}`;
        let cell = cells.get(key);
        if (!cell) cells.set(key, cell = [0, 0, 0, 0]);
        cell[0] += v.x; cell[1] += v.y; cell[2] += v.z; cell[3]++;
        return key;
      });
      if (new Set(keys).size < 3) continue; // shrunk to a line or a point
      const name = [...keys].sort().join(' ');
      const up = b.sub(a).cross(c.sub(a)).normalize().y;
      // Where a thin wing's two skins land together, the upper one's colour is kept.
      if (faces.get(name)?.up >= up) continue;
      const n = corners[0];
      const paint = colour ? [colour.getX(n), colour.getY(n), colour.getZ(n)] : mesh.material.color.toArray();
      faces.set(name, { keys, paint, up });
    }
  }
  const position = [], color = [];
  for (const { keys, paint } of faces.values()) {
    for (const key of keys) {
      const [x, y, z, n] = cells.get(key);
      position.push(x / n, y / n, z / n);
      color.push(...paint);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// model, with a plain copy of itself to show from far off. The result takes model's place and
// position: nothing else about using it changes.
export function withFar(model) {
  const shapes = shapesOf(model), key = shapes[0].mesh.geometry;
  if (!made.has(key)) made.set(key, plain(shapes));
  const both = new THREE.LOD();
  both.position.copy(model.position);
  model.position.set(0, 0, 0);
  both.addLevel(model, 0);
  both.addLevel(new THREE.Mesh(made.get(key), material), FAR_JET.range, 0.1);
  return both;
}

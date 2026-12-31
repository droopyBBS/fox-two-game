// The two small rear-view mirrors inside the A-10's canopy front arch. They only shine (a painted
// sky-over-ground face with a sun glint): nothing is really reflected. Numbers: config/a10-canopy.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { A10_CANOPY as C } from '../config/a10-canopy.js';
import { archPoint, outward, shift } from './canopy-shape.js';

const EYE = new THREE.Vector3(0, 0.01, 0);

// Where each mirror sits and the turn that faces it at the pilot, tipped along the arch.
function places() {
  const [apex, base, half, top] = C.bubble[0];
  return [-1, 1].map((s) => {
    const on = archPoint({ apex, base, half, top }, s * THREE.MathUtils.degToRad(C.mirrors.angle));
    const at = new THREE.Vector3(...shift(shift(on, outward(on), -C.mirrors.inset), [0, 0, 1], C.mirrors.aft));
    const turn = new THREE.Matrix4().lookAt(EYE, at, new THREE.Vector3(0, 1, 0)); // +z towards the eye
    turn.multiply(new THREE.Matrix4().makeRotationZ(-s * 0.55)).setPosition(at);
    return { on, turn };
  });
}

// An oval dish, `bulge` deep, facing +z.
function oval(width, height, bulge) {
  const g = new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  g.rotateX(Math.PI / 2);
  g.scale(width / 2, height / 2, bulge);
  return g;
}

function painted(geometry, colourAt) {
  const g = geometry.toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) colourAt(p.getY(i)).toArray(colours, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

export function createA10CanopyMirrors() {
  const { width, height, sky, ground } = C.mirrors;
  const high = new THREE.Color(sky), low = new THREE.Color(ground);
  const black = new THREE.Color(C.black);
  const parts = [];
  for (const { on, turn } of places()) {
    const housing = painted(oval(width + 0.014, height + 0.014, -0.022), () => black); // its back
    const rim = painted(oval(width + 0.014, height + 0.014, 0.004), () => black);
    const face = painted(oval(width, height, 0.009), (y) => low.clone().lerp(high, THREE.MathUtils.smoothstep(y / height, -0.22, 0.2)));
    face.translate(0, 0, 0.0015);
    for (const g of [housing, rim, face]) parts.push(g.applyMatrix4(turn));
    // The stalk back to the arch.
    const end = new THREE.Vector3().setFromMatrixPosition(turn), from = new THREE.Vector3(...on);
    const stalk = new THREE.CylinderGeometry(0.006, 0.006, from.distanceTo(end), 6);
    stalk.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(from).normalize()));
    stalk.translate(...from.clone().add(end).multiplyScalar(0.5).toArray());
    parts.push(painted(stalk, () => black));
  }
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshPhongMaterial({
    vertexColors: true, specular: 0xbbbbbb, shininess: 90, emissive: 0x000000, side: THREE.DoubleSide,
  }));
}

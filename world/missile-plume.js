// The rocket motor's flame close up, for the missiles with a `plume` in config/missile.js: a white
// hot core with shock diamonds inside an orange sheath that fades out behind. One draw call, added
// onto the picture, soft at the edges. The base is at the origin, the flame runs towards +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// profile: [how far back (0..1 of the length), radius, brightness]
function sheet(profile, length, width, from, to) {
  const g = new THREE.LatheGeometry(profile.map(([t, r]) => new THREE.Vector2(r * width, t * length)), 12).rotateX(Math.PI / 2);
  const at = g.attributes.position, colours = new Float32Array(at.count * 3);
  const a = new THREE.Color().setRGB(...from), b = new THREE.Color().setRGB(...to), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const n = i % profile.length;
    c.copy(a).lerp(b, profile[n][0] / profile[profile.length - 1][0]).multiplyScalar(profile[n][2]);
    colours.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

export const PLUME_MATERIAL = new THREE.ShaderMaterial({
  vertexShader: `
    attribute vec3 color; varying vec3 vColor; varying vec3 vNormal; varying vec3 vView;
    void main() {
      vec4 view = modelViewMatrix * vec4(position, 1.0);
      vColor = color; vNormal = normalMatrix * normal; vView = -view.xyz;
      gl_Position = projectionMatrix * view;
    }`,
  fragmentShader: `
    varying vec3 vColor; varying vec3 vNormal; varying vec3 vView;
    void main() {
      float facing = abs(dot(normalize(vNormal), normalize(vView)));
      gl_FragColor = vec4(vColor, facing * facing);
    }`,
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
});

// length and width (the radius at its fattest) in metres.
export function plumeGeometry({ length, width }) {
  const sheath = sheet([[0, 0.35, 0.9], [0.08, 0.85, 0.85], [0.2, 1, 0.7], [0.45, 0.82, 0.4], [0.7, 0.55, 0.16], [1, 0.05, 0]],
    length, width, [1, 0.74, 0.3], [1, 0.45, 0.05]);
  const core = sheet([[0, 0.3, 1], [0.05, 0.5, 1], [0.09, 0.3, 0.75], [0.14, 0.45, 0.95], [0.18, 0.25, 0.6], [0.23, 0.34, 0.7], [0.36, 0.03, 0]],
    length, width, [1, 0.98, 0.9], [1, 0.75, 0.4]);
  return mergeGeometries([sheath, core]);
}

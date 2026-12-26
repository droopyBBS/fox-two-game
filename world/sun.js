// The sun you see: a soft-edged disc with a halo, far off in the sky. Where it is and what colour
// comes from daylight-curve.js (sunAt).
//
// It is drawn straight after the sky, without depth, so the ground, sea, hills, hangars and jets
// all paint over it. The stars are see-through, so they draw later: daylight.js blanks the ones
// near the sun. The painting over only works while it stays in the solid (not see-through) drawing
// pass, so it blends with CustomBlending and `transparent` left off.
import * as THREE from 'three';
import { DAYLIGHT } from '../config/daylight.js';

const vertexShader = `
  varying vec2 at;
  void main() {
    at = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// at is -1 to 1 across the square; disc is the disc's radius in the same measure.
const fragmentShader = `
  uniform vec3 disc_color; uniform vec3 halo_color;
  uniform float disc; uniform float halo; uniform float strength;
  varying vec2 at;
  void main() {
    float r = length(at);
    float core = 1.0 - smoothstep(disc * 0.82, disc * 1.18, r);
    float edge = max(0.0, 1.0 - r);
    float near = max(0.0, 1.0 - r / (disc * 5.0));
    float glow = halo * (0.45 * edge * edge * edge + 0.55 * near * near);
    float a = max(core, glow) * strength;
    if (a < 0.002) discard;
    gl_FragColor = vec4(mix(halo_color, disc_color, core), a);
    #include <colorspace_fragment>
    // A little grain, so the faint outer halo does not show rings.
    gl_FragColor.a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  }`;

export function createSun(scene) {
  const { distance, size, haloSize } = DAYLIGHT.disc;
  const half = distance * Math.tan(THREE.MathUtils.degToRad(haloSize / 2));
  const uniforms = {
    disc_color: { value: new THREE.Color() }, halo_color: { value: new THREE.Color() },
    disc: { value: size / haloSize }, halo: { value: 0 }, strength: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    depthTest: false, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), material);
  mesh.renderOrder = -1.8; // after the sky (-2), before the ground (-1) and all other solid things
  mesh.userData.overlay = true; // not in the targeting pod's picture
  scene.add(mesh);

  // look: what sunAt gave.
  function set(look) {
    mesh.visible = look.strength > 0.001;
    mesh.position.set(...look.direction).multiplyScalar(distance);
    mesh.lookAt(0, 0, 0); // you are always at the middle: the world slides, the sky does not
    uniforms.disc_color.value.setRGB(...look.disc, THREE.SRGBColorSpace);
    uniforms.halo_color.value.setRGB(...look.halo, THREE.SRGBColorSpace);
    uniforms.halo.value = look.glow;
    uniforms.strength.value = look.strength;
  }

  return { set };
}

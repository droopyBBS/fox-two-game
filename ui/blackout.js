// Draws blackout (a black veil) and redout (a red one) over the view. The shape is placed straight in front of each
// eye by the shader, so it moves with the head with no lag, whatever else is switched off.
import * as THREE from 'three';

const vertexShader = `
  void main() {
    gl_Position = projectionMatrix * vec4(position, 1.0); // measured from the eye
  }`;

const fragmentShader = `
  uniform float grey, tunnel, red;
  void main() {
    // Blackout is the same flat veil as redout, in black: it thickens as one over the whole view.
    float alpha = 1.0 - (1.0 - grey) * (1.0 - 0.9 * red);
    vec3 colour = mix(vec3(0.0), vec3(0.45, 0.0, 0.0), red / max(red + grey, 0.001));
    gl_FragColor = vec4(colour, alpha);
  }`;

export function createBlackout(scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: { grey: { value: 0 }, tunnel: { value: 0 }, red: { value: 0 } },
    vertexShader, fragmentShader,
    side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), material);
  mesh.renderOrder = 15; // over the cockpit and helmet display, under the menu
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.overlay = true; // for the pilot only: not in the targeting pod's picture
  scene.add(mesh);

  // vision: { grey, tunnel, red } from sim/g-load.js, or null to show nothing.
  function update(vision) {
    mesh.visible = !!vision && vision.grey + vision.tunnel + vision.red > 0;
    if (!mesh.visible) return;
    for (const name of ['grey', 'tunnel', 'red']) material.uniforms[name].value = vision[name];
  }

  return { update };
}

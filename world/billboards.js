// A lot of soft round sprites that always face you, in one draw call: smoke puffs and glows.
// Each has a place, a size in metres, and a colour with opacity. `minAngle` (radians) keeps a
// sprite from getting smaller on screen than that, so a far glow stays a dot you can see.
import * as THREE from 'three';

// A soft cloud: a round gradient with a few lumps, drawn by code.
function cloudTexture(lumpy) {
  const size = 64, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const blob = (x, y, r, a) => {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, `rgba(255,255,255,${a})`);
    fill.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
  };
  blob(32, 32, 30, lumpy ? 0.9 : 1);
  if (lumpy) for (let k = 0; k < 7; k++) blob(32 + (Math.random() - 0.5) * 22, 32 + (Math.random() - 0.5) * 22, 12 + Math.random() * 8, 0.3);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createBillboards({ most, additive = false, lumpy = true, minAngle = 0 }) {
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.attributes.position);
  geometry.setAttribute('uv', quad.attributes.uv);
  const spots = new Float32Array(most * 4), tints = new Float32Array(most * 4);
  const spotAttribute = new THREE.InstancedBufferAttribute(spots, 4); // x, y, z, size
  const tintAttribute = new THREE.InstancedBufferAttribute(tints, 4); // r, g, b, opacity
  spotAttribute.setUsage(THREE.DynamicDrawUsage);
  tintAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('spot', spotAttribute);
  geometry.setAttribute('tint', tintAttribute);
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: cloudTexture(lumpy) }, minAngle: { value: minAngle } },
    vertexShader: `
      attribute vec4 spot; attribute vec4 tint; uniform float minAngle;
      varying vec2 vUv; varying vec4 vTint;
      void main() {
        vec4 view = modelViewMatrix * vec4(spot.xyz, 1.0);
        float size = max(spot.w, -view.z * minAngle);
        view.xy += position.xy * size;
        vUv = uv; vTint = tint;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec2 vUv; varying vec4 vTint;
      void main() {
        float a = texture2D(map, vUv).a * vTint.a;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vTint.rgb, a);
      }`,
    transparent: true, depthWrite: false, fog: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = additive ? 6 : 5;
  let n = 0;

  return {
    mesh,
    // Start a frame's worth of sprites.
    begin() { n = 0; },
    // x, y, z in the drawing's axes; false if it is full.
    add(x, y, z, size, r, g, b, opacity) {
      if (n >= most) return false;
      spots.set([x, y, z, size], n * 4);
      tints.set([r, g, b, opacity], n * 4);
      n++;
      return true;
    },
    end() {
      geometry.instanceCount = n;
      // Send only the part in use: the buffers can be large.
      for (const a of [spotAttribute, tintAttribute]) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * 4); }
      spotAttribute.needsUpdate = true;
      tintAttribute.needsUpdate = true;
    },
  };
}

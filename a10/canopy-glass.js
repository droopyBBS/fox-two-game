// The A-10's glazing material: one see-through shader that looks different from the two sides (the
// gold windscreen is strong from outside and faint from the seat), with a reflected sky, a sun glint
// and a rainbow sheen at a slant. The "reflections" are worked out from the scene's two lights: no
// extra pictures are rendered. From the seat the glass fills nearly the whole view and shows little,
// so the inside face is drawn the cheap way: tint, rim and one glint. Numbers: config/a10-canopy.js.
import * as THREE from 'three';

const vertexShader = /* glsl */`
  varying vec3 vNormalView;
  varying vec3 vToEye;
  void main() {
    vec4 at = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalMatrix * normal;
    vToEye = -at.xyz;
    gl_Position = projectionMatrix * at;
  }
`;

const fragmentShader = /* glsl */`
  #include <common>
  #include <lights_pars_begin>
  uniform vec3 outTint, inTint;
  uniform vec4 outLook;           // alpha, rim, shine, glint
  uniform vec3 inLook;            // alpha, rim, glint
  uniform float outRainbow;
  varying vec3 vNormalView;
  varying vec3 vToEye;
  void main() {
    vec3 sky = vec3(0.6), ground = vec3(0.2), up = vec3(0.0, 1.0, 0.0), sun = vec3(0.3), toSun = up;
    #if NUM_HEMI_LIGHTS > 0
      sky = hemisphereLights[0].skyColor * 0.45;
      ground = hemisphereLights[0].groundColor * 0.45;
      up = hemisphereLights[0].direction;
    #endif
    #if NUM_DIR_LIGHTS > 0
      sun = directionalLights[0].color;
      toSun = directionalLights[0].direction;
    #endif
    float light = clamp(dot(sky + sun * 0.25, vec3(0.33)), 0.04, 1.0);
    vec3 n = normalize(vNormalView) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 v = normalize(vToEye);
    float facing = dot(n, v);
    float slant = 1.0 - abs(facing);
    float rim = slant * slant * slant;
    vec3 r = 2.0 * facing * n - v; // the view mirrored in the glass

    if (!gl_FrontFacing) { // from the seat
      float glint = inLook.z * pow(max(dot(r, toSun), 0.0), 220.0);
      gl_FragColor = vec4(inTint * light + sun * glint, clamp(inLook.x + inLook.y * rim + glint, 0.0, 1.0));
      #include <colorspace_fragment>
      return;
    }

    // The body of the glass, then the sky and ground seen in it, the sheen and the sun.
    float alpha = clamp(outLook.x + outLook.y * rim, 0.0, 1.0);
    vec3 colour = outTint * light;
    float height = dot(r, up);
    vec3 seen = mix(ground, sky * (1.15 - 0.45 * clamp(height, 0.0, 1.0)), smoothstep(-0.12, 0.12, height));
    // Two soft bright bands, so the curve of the glass shows as it moves.
    float band = smoothstep(0.1, 0.0, abs(height - 0.42)) + 0.6 * smoothstep(0.05, 0.0, abs(height - 0.68));
    seen += sky * band * 0.7;
    float mirrored = clamp(outLook.z * (0.12 + 0.9 * rim + 0.3 * band), 0.0, 0.9);
    colour = mix(colour, seen, mirrored / max(alpha + mirrored, 0.001));
    alpha = alpha + mirrored * (1.0 - alpha);

    vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (slant * 2.4 + r.x * 0.6 + vec3(0.0, 0.33, 0.67)));
    float sheen = outRainbow * smoothstep(0.25, 0.7, slant);
    colour = mix(colour, rainbow * light, clamp(sheen * 1.6, 0.0, 0.7));
    alpha = alpha + sheen * (1.0 - alpha);

    float glint = outLook.w * (pow(max(dot(r, toSun), 0.0), 220.0) + 0.12 * pow(max(dot(r, toSun), 0.0), 12.0));
    colour += sun * glint;
    alpha = clamp(alpha + glint, 0.0, 1.0);
    gl_FragColor = vec4(colour, alpha);
    #include <colorspace_fragment>
  }
`;

const made = new Map(); // look -> its material, so every jet shares them

function material(glass) {
  if (!made.has(glass)) {
    made.set(glass, new THREE.ShaderMaterial({
      vertexShader, fragmentShader, lights: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        outTint: { value: new THREE.Color(glass.out.tint) },
        inTint: { value: new THREE.Color(glass.in.tint) },
        outLook: { value: new THREE.Vector4(glass.out.alpha, glass.out.rim, glass.out.shine, glass.out.glint) },
        inLook: { value: new THREE.Vector3(glass.in.alpha, glass.in.rim, glass.in.glint) },
        outRainbow: { value: glass.out.rainbow },
      },
    }));
  }
  return made.get(glass);
}

// Turn every triangle to face away from the middle of the cockpit: the shader tells the two sides
// of the glass apart by it.
function faceOutwards(geometry) {
  const p = geometry.attributes.position, index = geometry.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const list = Array.from(index.array);
  for (let i = 0; i < list.length; i += 3) {
    a.fromBufferAttribute(p, list[i]);
    b.fromBufferAttribute(p, list[i + 1]);
    c.fromBufferAttribute(p, list[i + 2]);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3;
    if (n.x * x + n.y * (y + 0.6) < 0) [list[i + 1], list[i + 2]] = [list[i + 2], list[i + 1]];
  }
  geometry.setIndex(list);
  geometry.computeVertexNormals();
  return geometry;
}

// A pane (an indexed geometry) as a mesh. glass: a block of config/a10-canopy.js.
export function glassMesh(geometry, glass) {
  const mesh = new THREE.Mesh(faceOutwards(geometry), material(glass));
  mesh.renderOrder = 1; // before the HUD's symbols
  return mesh;
}

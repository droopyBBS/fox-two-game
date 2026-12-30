// Everything drawn for a crash: flames over the eyes, the black, the explosion, and the jet as seen
// by the replay's camera (where that is: sim/replay-camera.js).
import * as THREE from 'three';
import { CRASH } from '../config/crash.js';
import { CG } from '../config/landing-gear.js';
import { createExplosion } from './crash-explosion.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Placed straight in front of each eye by the shader (as ui/blackout.js does), so it fills the view
// however the head turns.
const vertexShader = `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * vec4(position, 1.0);
  }`;

const fragmentShader = `
  uniform float flash, fire, dim, time;
  varying vec3 direction;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec3 d = normalize(direction);
    vec2 p = d.xy / (0.6 - d.z);                 // 0 straight ahead, larger towards the edges
    vec2 q = p * 3.0 + vec2(0.0, -time * 3.0);   // flames lick upwards
    float n = noise(q) * 0.5 + noise(q * 2.1 + 7.0 - time) * 0.3 + noise(q * 4.3 + vec2(0.0, -time * 5.0)) * 0.2;
    float heat = clamp(fire * 3.5 - length(p) * 1.1 - 0.35 + (n - 0.5) * 0.9, 0.0, 1.0); // red floods in from the middle
    vec3 colour = mix(vec3(0.45, 0.0, 0.0), vec3(1.0, 0.1, 0.02), smoothstep(0.0, 0.6, heat));
    float alpha = smoothstep(0.0, 0.2, heat);
    colour = mix(colour, vec3(1.0, 0.97, 0.85), flash);
    alpha = max(alpha, flash);
    colour *= 1.0 - dim;
    alpha = max(alpha, dim);
    gl_FragColor = vec4(colour, alpha);
  }`;

// A pose is [north, east, altitude, q0, q1, q2, q3] (sim/crash-replay.js).
const turnOf = (p, out) => out.set(p[5], -p[6], -p[4], p[3]);

export function createCrashView(jet, world) {
  const material = new THREE.ShaderMaterial({
    uniforms: { flash: { value: 0 }, fire: { value: 0 }, dim: { value: 0 }, time: { value: 0 } },
    vertexShader, fragmentShader,
    side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  });
  const cover = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), material);
  cover.renderOrder = 40;
  cover.frustumCulled = false;
  cover.visible = false;
  jet.add(cover);
  const explosion = createExplosion(world);

  const at = new THREE.Vector3();       // the replay camera, in the world's axes
  const eye = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const back = new THREE.Quaternion();
  const here = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let clock = 0;

  function show(flash, fire, dim) {
    const u = material.uniforms;
    u.flash.value = flash; u.fire.value = fire; u.dim.value = dim; u.time.value = clock;
    cover.visible = flash + fire + dim > 0.001;
  }

  function start(crash) {
    clock = 0;
    explosion.set(here.set(crash[1], crash[2], -crash[0]));
  }

  // phase: 'fire', 'black', 'replay' or 'hold'; t: seconds into it.
  // switching: how black the screen is for a change of view in the replay, 0 to 1.
  // blast: the explosion's age in seconds, negative while it is not to be seen.
  // dead: an ejection killed you: the screen goes black, with no flames.
  function update(phase, t, dt, switching, blast, dead = false) {
    clock += dt;
    if (phase === 'fire' && dead) show(0, 0, smooth(0, CRASH.fire, t));
    else if (phase === 'fire') show(0, smooth(0, 0.06, t), smooth(CRASH.fire * 0.4, CRASH.fire, t));
    else if (phase === 'black') show(0, 0, 1);
    else show(0, 0, Math.max(switching, phase === 'replay' ? 1 - smooth(0, CRASH.fadeIn, t) : 0));
    explosion.draw(blast);
  }

  // Puts you at the camera, looking its way with the horizon level, and draws the jet at pose.
  // camera: { north, east, altitude, heading }. blownUp: the jet has hit and is gone.
  function place(camera, pose, plane, blownUp) {
    at.set(camera.east, camera.altitude, -camera.north);
    turnOf(pose, turn);
    eye.set(...CG).applyQuaternion(turn);
    eye.set(pose[1] - eye.x, pose[2] - eye.y, -pose[0] - eye.z).sub(at); // from the camera to the jet
    jet.quaternion.setFromEuler(euler.set(0, -camera.heading, 0));
    world.position.copy(at).negate();
    back.copy(jet.quaternion).invert();
    plane.position.copy(eye.applyQuaternion(back));
    plane.quaternion.copy(back).multiply(turn);
    plane.visible = !blownUp;
  }

  function reset() {
    explosion.clear();
    cover.visible = false;
  }

  return { start, update, place, reset };
}

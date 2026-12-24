// Everything drawn for a crash: flames over the eyes, the black, and the replay camera that stands
// off from the crash and shows the jet coming in.
import * as THREE from 'three';
import { CRASH } from '../config/crash.js';
import { CG } from '../config/landing-gear.js';
import { heightAt } from '../sim/terrain.js';
import { createEjectionEffects } from './ejection-effects.js';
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
  const effects = createEjectionEffects(world);
  const explosion = createExplosion(world, effects);

  const at = new THREE.Vector3();       // the replay camera, in the world's axes
  const eye = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const back = new THREE.Quaternion();
  const here = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let yaw = 0, pitch = 0;
  let tracking = false; // the camera has found the jet and now follows it
  let clock = 0, step = 0;
  let blownUp = false;  // the replayed jet has hit and is gone

  function show(flash, fire, dim) {
    const u = material.uniforms;
    u.flash.value = flash; u.fire.value = fire; u.dim.value = dim; u.time.value = clock;
    cover.visible = flash + fire + dim > 0.001;
  }

  // The crash pose, and one a moment earlier to tell which way the jet was going.
  function start(crash, earlier) {
    clock = 0;
    tracking = false;
    blownUp = false;
    effects.clear();
    explode(crash);
    let vn = crash[0] - earlier[0], ve = crash[1] - earlier[1];
    const speed = Math.hypot(vn, ve);
    if (speed < 1) { vn = 1; ve = 0; } else { vn /= speed; ve /= speed; }
    // Off to the side and a little back along the track, so the jet is seen coming and passing.
    const north = crash[0] + CRASH.distance * (-0.9 * ve - 0.44 * vn);
    const east = crash[1] + CRASH.distance * (0.9 * vn - 0.44 * ve);
    const alt = Math.max(crash[2] + CRASH.height, heightAt(north, east) + 3);
    at.set(east, alt, -north);
  }

  // The camera gets a clear scene for the replay: the fire over your eyes is old news by then.
  function replayStarts() { effects.clear(); explosion.clear(); }
  function impact(crash) { blownUp = true; explode(crash); }
  function explode(crash) {
    here.set(crash[1], crash[2], -crash[0]);
    effects.wreck(here);
    explosion.boom(here);
  }

  // phase: 'fire', 'black', 'replay' or 'hold'; t: seconds into it.
  function update(phase, t, dt) {
    clock += dt;
    step = dt;
    if (phase === 'fire') show(0, smooth(0, 0.06, t), smooth(CRASH.fire * 0.4, CRASH.fire, t));
    else if (phase === 'black') show(0, 0, 1);
    else show(0, 0, phase === 'replay' ? 1 - smooth(0, CRASH.fadeIn, t) : 0);
    effects.update(dt);
    explosion.update(dt);
  }

  // Stands the camera off from the crash, turning smoothly to keep the jet in front of you
  // (horizon kept level), and draws the jet at pose.
  function place(pose, plane) {
    turnOf(pose, turn);
    eye.set(...CG).applyQuaternion(turn);
    eye.set(pose[1] - eye.x, pose[2] - eye.y, -pose[0] - eye.z).sub(at); // from the camera to the jet
    const aimYaw = Math.atan2(-eye.x, -eye.z), aimPitch = Math.atan2(eye.y, Math.hypot(eye.x, eye.z));
    if (!tracking) { yaw = aimYaw; pitch = aimPitch; tracking = true; }
    else {
      const k = 1 - Math.exp(-CRASH.follow * step);
      yaw += Math.atan2(Math.sin(aimYaw - yaw), Math.cos(aimYaw - yaw)) * k;
      pitch += (aimPitch - pitch) * k;
    }
    jet.quaternion.setFromEuler(euler.set(pitch, yaw, 0));
    world.position.copy(at).negate();
    back.copy(jet.quaternion).invert();
    plane.position.copy(eye.applyQuaternion(back));
    plane.quaternion.copy(back).multiply(turn);
    plane.visible = !blownUp;
  }

  function reset() {
    effects.clear();
    explosion.clear();
    blownUp = false;
    cover.visible = false;
  }

  return { start, replayStarts, impact, update, place, reset };
}

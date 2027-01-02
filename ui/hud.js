// Head-up display. Symbols are drawn by viewing direction, so they appear infinitely
// far away (lined up with the real horizon) and are only visible through the glass.
import * as THREE from 'three';
import { UI } from '../config/ui.js';
import { PERFORMANCE } from '../config/performance.js';
import { runwayCue } from './runway-cue.js';
import { drawGunSight } from './gun-sight.js';
import { drawA10Hud } from './hud-a10.js';
import { drawSu27Hud } from './hud-su27.js';
import { drawGroundHud } from './hud-ground.js';
import { drawA10Ground } from './hud-ground-a10.js';
import { drawF18Ground } from './hud-ground-f18.js';
import { tgp } from '../sim/tgp.js';
import { airframe } from '../sim/airframe.js';
import { F16 } from '../config/f16.js';
import { armText } from './hud-arm.js';
import { drawAmraamHud } from './hud-amraam.js';
import { drawHarmCue } from './hud-harm.js';

// The picture covers these slopes (tangents of the angle from straight ahead).
const LEFT = -0.15, RIGHT = 0.15, BOTTOM = -0.19, TOP = 0.1;
const SIZE = 512;
const SCALE = SIZE / (RIGHT - LEFT);
const HEIGHT = Math.round((TOP - BOTTOM) * SCALE);
const GREEN = '#2bff6a';
const RAD = Math.PI / 180;
const LOCK_BOX = 2.2; // degrees across, as the helmet box

const px = (x) => (x - LEFT) * SCALE;
const py = (y) => (TOP - y) * SCALE;

// Is a direction (in the cockpit's frame) inside the picture the HUD can show? slack > 0 makes
// the picture a little smaller, so something leaving it does not flicker at the edge.
export function inHudPicture(dir, slack = false) {
  if (dir.z > -0.3) return false;
  const x = dir.x / -dir.z, y = dir.y / -dir.z, m = slack ? 0.02 : 0;
  return x > LEFT + m && x < RIGHT - m && y > BOTTOM + m && y < TOP - m;
}

export function createHud() {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;

  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: texture } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 direction;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        // Multiplying from this side undoes the jet's rotation.
        direction = (vec4(world.xyz - cameraPosition, 0.0) * modelMatrix).xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      varying vec3 direction;
      void main() {
        vec2 slope = direction.xy / -direction.z;
        vec2 uv = (slope - vec2(${LEFT.toFixed(3)}, ${BOTTOM.toFixed(3)})) / vec2(${(RIGHT - LEFT).toFixed(3)}, ${(TOP - BOTTOM).toFixed(3)});
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
        gl_FragColor = texture2D(map, uv);
      }`,
  });
  const { width, height, x, y, z } = UI.hudGlass;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  mesh.renderOrder = 2;

  const up = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const side = new THREE.Vector3();
  const point = new THREE.Vector3();

  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  function text(value, x, y, align = 'center') {
    g.textAlign = align;
    g.fillText(value, x, y);
  }

  // A point on the pitch ladder: so many degrees above the horizon and to the side.
  function project(elevation, across) {
    const flat = Math.cos(elevation * RAD);
    point.copy(forward).multiplyScalar(flat * Math.cos(across * RAD))
      .addScaledVector(side, flat * Math.sin(across * RAD))
      .addScaledVector(up, Math.sin(elevation * RAD));
    return point.z < -0.3 ? [px(point.x / -point.z), py(point.y / -point.z)] : null;
  }

  function ladder() {
    for (let degrees = -85; degrees <= 85; degrees += 5) {
      const horizon = degrees === 0;
      const inner = 1.3;
      const outer = horizon ? 7 : 3.5;
      g.setLineDash(degrees < 0 ? [8, 6] : []);
      for (const s of [-1, 1]) {
        const a = project(degrees, s * inner);
        const b = project(degrees, s * outer);
        if (!a || !b) continue;
        line(a[0], a[1], b[0], b[1]);
        if (!horizon) {
          g.setLineDash([]);
          text(String(degrees), b[0] + s * 18, b[1]);
          g.setLineDash(degrees < 0 ? [8, 6] : []);
        }
      }
    }
    g.setLineDash([]);
  }

  // The radar lock, as on the helmet: a thin full square round the plane when it is within the
  // glass, and LOCK in any case. towards: the direction of the locked plane in the world, or null.
  const toLock = new THREE.Vector3();
  function lockMark(towards, jetQuaternion, ready = false) {
    if (ready) { // a missile is ready to fire: a big steady LOCK, whether or not the plane is in the glass
      g.font = 'bold 44px monospace';
      text('LOCK', px(0), py(0.045));
    }
    if (!towards) return;
    if (!ready) {
      g.font = 'bold 27px monospace';
      text('LOCK', px(0), py(0.045));
    }
    toLock.copy(towards).applyQuaternion(jetQuaternion.clone().invert());
    if (toLock.z > -0.3) return;
    const half = Math.tan(LOCK_BOX * RAD / 2) * SCALE;
    const x = px(toLock.x / -toLock.z), y = py(toLock.y / -toLock.z);
    g.lineWidth = 3;
    g.strokeRect(x - half, y - half, half * 2, half * 2);
    g.lineWidth = 4;
  }

  // data: flight readings. jetQuaternion: the attitude being drawn this frame.
  // locked: which way the locked plane lies in the world, or null (see target-boxes.js).
  let drawn = -Infinity;
  function draw(data, jetQuaternion, locked = null) {
    // Sending a new picture to the headset costs time, so not every frame (3 ms of slack for jitter).
    const now = performance.now(), rate = PERFORMANCE.hudRate;
    if (rate && now - drawn < 1000 / rate - 3) return;
    drawn = now;
    g.clearRect(0, 0, SIZE, HEIGHT);
    g.strokeStyle = g.fillStyle = GREEN;
    g.lineWidth = 4;
    g.textBaseline = 'middle';
    g.font = 'bold 28px monospace';

    up.set(0, 1, 0).applyQuaternion(jetQuaternion.clone().invert());
    const [u, v, w] = data.velocity;
    // The ladder is centred on where the jet is going, flattened to the horizon.
    forward.set(v, -w, -u).addScaledVector(up, -forward.dot(up));
    if (forward.lengthSq() < 1) forward.set(0, 0, -1).addScaledVector(up, up.z);
    forward.normalize();
    side.crossVectors(forward, up);
    if (airframe() === 'a10') { // its own symbols on the same glass (hud-a10.js)
      drawA10Hud(g, { px, py, text, project, size: SCALE }, data, jetQuaternion, locked);
      drawA10Ground(g, { px, py, text, project }, tgp.status(), data.flash, data.weapon?.bomb, data.weapon?.left);
      texture.needsUpdate = true;
      return;
    }
    if (airframe() === 'su27') { // its own symbols on the same glass (hud-su27.js)
      drawSu27Hud(g, { px, py, text, size: SCALE }, data);
      texture.needsUpdate = true;
      return;
    }
    ladder();

    // Where the nose points
    line(px(0) - 14, py(0), px(0) - 5, py(0));
    line(px(0) + 5, py(0), px(0) + 14, py(0));
    line(px(0), py(0) - 9, px(0), py(0) - 3);

    // Where the jet is actually going, held at the edge of the glass when outside it
    const ahead = Math.max(u, 1);
    const mx = px(THREE.MathUtils.clamp(v / ahead, -0.11, 0.11));
    const my = py(THREE.MathUtils.clamp(-w / ahead, -0.16, 0.07));
    g.beginPath();
    g.arc(mx, my, 10, 0, Math.PI * 2);
    g.stroke();
    line(mx - 26, my, mx - 10, my);
    line(mx + 10, my, mx + 26, my);
    line(mx, my - 10, mx, my - 20);

    g.font = 'bold 34px monospace';
    for (const [value, x] of [[Math.round(data.knots), -0.092], [Math.round(data.feet / 10) * 10, 0.092]]) {
      g.clearRect(px(x) - 54, py(-0.05) - 22, 108, 44);
      g.strokeRect(px(x) - 54, py(-0.05) - 22, 108, 44);
      text(String(value), px(x), py(-0.05) + 1);
    }
    text(String(Math.round(data.heading) % 360).padStart(3, '0'), px(0), py(0.07));
    g.font = 'bold 27px monospace';
    text(`G ${data.g.toFixed(1)}`, px(-0.135), py(0.03), 'left');
    if (!data.onGround) {
      const cue = runwayCue(data);
      text(`RWY ${cue.distance}`, px(0.135), py(0.03), 'right');
      text(cue.steer, px(0.135), py(0.008), 'right');
    }
    // With arming switches (the F-16), their line comes first and the rest of the column moves down.
    const drop = F16.armSwitches ? 0.023 : 0;
    if (drop) text(armText(data.flash), px(-0.135), py(-0.075), 'left');
    text(`M ${data.mach.toFixed(2)}`, px(-0.135), py(-0.075 - drop), 'left');
    text(`AOA ${data.alpha.toFixed(0)}`, px(-0.135), py(-0.098 - drop), 'left');
    const arm = data.weapon;
    text(arm?.name ? `${arm.label ?? arm.name} ${arm.left}  ${arm.cue}`: `GUN ${String(data.rounds ?? 0).padStart(3, '0')}`, px(-0.135), py(-0.121 - drop), 'left');
    const amraam = data.weapon?.amraam; // the launch scale takes the right side below the altitude
    if (data.speedBrake) text('SPD BRK', px(0.135), py(amraam ? -0.022 : -0.075), 'right');
    drawGunSight(g, { px, py, text }, data);
    lockMark(locked, jetQuaternion, !!data.weapon?.ready);
    if (amraam) drawAmraamHud(g, { px, py, text, size: SCALE }, amraam, data.flash, locked, jetQuaternion);
    g.font = 'bold 27px monospace';
    const ground = airframe() === 'f18' ? drawF18Ground : drawGroundHud; // ground mode, each jet's own
    ground(g, { px, py, text, project }, tgp.status(), data.flash, data.weapon?.bomb);
    if (data.weapon?.harm) drawHarmCue(g, { px, py, text }, data.weapon.harm);
    if (data.message) text(data.message, px(0), py(-0.09));
    if (data.warning && data.flash) {
      g.font = 'bold 40px monospace';
      text(data.warning, px(0), py(-0.06));
    }
    texture.needsUpdate = true;
  }

  return { mesh, draw };
}

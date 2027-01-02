// How one missile and its smoke are drawn: the model with its motor's fire, and one puff of the
// trail. Shared by the missiles in the air now (missile-view.js) and the replay's (replay-missiles.js).
import * as THREE from 'three';
import { MISSILES } from '../config/missile.js';
import { buildMissile } from './missile-model.js';
import { PLUME_MATERIAL, plumeGeometry } from './missile-plume.js';

const S = MISSILES.smoke, GLOW = MISSILES.glow;
const RAD = Math.PI / 180;
const TYPES = ['aim9', 'aim120', 'r73', 'r27r', 'r27et', 'osa', 'igla', 'harm'];

let shapes = null; // the flames, shared by every body
function flameShapes() {
  if (shapes) return shapes;
  const F = MISSILES.flame;
  const plumes = {}; // the flames of the missiles with their own (config `plume`)
  for (const [type, m] of Object.entries(MISSILES)) if (m.plume) plumes[type] = plumeGeometry(m.plume.flame);
  shapes = {
    plumes,
    cone: new THREE.ConeGeometry(F.width, F.length, 10).rotateX(Math.PI / 2).translate(0, 0, F.length / 2), // base at the nozzle, tip behind
    flame: new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }),
    core: new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  return shapes;
}

export const isLit = (m) => {
  const drop = MISSILES[m.type].drop ?? MISSILES.drop;
  return m.age > drop && m.age - drop < MISSILES[m.type].burn;
};

// One missile's body, which holds a model of each kind and shows the one it is given.
export function createMissileBody(parent) {
  const { plumes, cone, flame: flameMaterial, core: coreMaterial } = flameShapes();
  const mesh = new THREE.Group();
  const models = {};
  for (const type of TYPES) {
    models[type] = buildMissile(type);
    models[type].visible = false;
    mesh.add(models[type]);
  }
  const flame = new THREE.Mesh(cone, flameMaterial);
  const core = new THREE.Mesh(cone, coreMaterial);
  core.scale.set(0.45, 0.45, 0.6);
  const plume = new THREE.Mesh(plumes.aim9, PLUME_MATERIAL);
  plume.renderOrder = 6; // over its own smoke
  mesh.add(flame, core, plume);
  mesh.visible = false;
  mesh.frustumCulled = false;
  parent.add(mesh);

  const dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(), tip = new THREE.Quaternion();
  const still = new THREE.Vector3(0, 0, 1);

  return {
    mesh,
    // m: { type, n, e, u, vn, ve, vu, age } as sim/missile.js has it.
    // random(i): the flame's flicker, 0 to 1; the replay gives its own, which can hold still.
    pose(m, random = Math.random) {
      const drop = MISSILES[m.type].drop ?? MISSILES.drop;
      const lit = isLit(m), length = MISSILES[m.type].length;
      mesh.visible = true;
      mesh.position.set(m.e, m.u, -m.n);
      dir.set(m.ve, m.vu, -m.vn);
      if (dir.lengthSq() > 1) {
        dir.normalize();
        mesh.quaternion.setFromUnitVectors(still, dir.clone().negate()); // +z trails behind
        // Falling off the rail, the nose tips down until the motor lights.
        const tipped = Math.min(1, m.age / drop) * MISSILES.dropPitch * RAD;
        if (drop > 0.5 && m.age < drop + 0.4) { // a rail-launched one does not tip
          axis.crossVectors(dir, up);
          if (axis.lengthSq() > 1e-6) {
            tip.setFromAxisAngle(axis.normalize(), -tipped * (m.age < drop ? 1 : 1 - (m.age - drop) / 0.4));
            mesh.quaternion.premultiply(tip);
          }
        }
      }
      for (const [type, model] of Object.entries(models)) model.visible = type === m.type;
      const own = MISSILES[m.type].plume;
      flame.position.z = core.position.z = length / 2 - 0.05;
      plume.position.z = length / 2 - 0.03;
      const flicker = 0.85 + random(0) * 0.3;
      flame.visible = core.visible = lit && !own;
      flame.scale.set(flicker, flicker, flicker * (0.85 + 0.3 * random(1)));
      plume.visible = lit && !!own;
      if (own) {
        plume.geometry = plumes[m.type];
        plume.scale.set(0.92 + 0.16 * random(2), 0.92 + 0.16 * random(3), flicker);
      }
    },
  };
}

// The motor's glow on the nozzle. body: the missile's body as posed, or nothing.
const spot = new THREE.Vector3();
export function drawMotorGlow(glow, m, body) {
  if (!isLit(m)) return;
  const own = MISSILES[m.type].plume;
  const back = MISSILES[m.type].length / 2 + 0.3, v = Math.hypot(m.vn, m.ve, m.vu) || 1;
  spot.set(m.e - (m.ve / v) * back, m.u - (m.vu / v) * back, -m.n + (m.vn / v) * back);
  // The newer, smaller glow sits on the nozzle as drawn, which tips as the missile drops away.
  if (own && body) spot.set(0, 0, back).applyQuaternion(body.mesh.quaternion).add(body.mesh.position);
  glow.add(spot.x, spot.y, spot.z, own?.glow ?? GLOW.size, ...GLOW.colour, own ? 0.75 : 0.95);
}

// One puff of smoke of this age, at x, y, z. p: { look, grow, shade, hot }.
export function drawPuff(smoke, p, x, y, z, age) {
  const t = age / S.life;
  const look = p.look, from = (look.size ?? look.smoke)[0], to = (look.size ?? look.smoke)[1];
  const size = from + (to - from) * Math.sqrt(t) * p.grow;
  const heat = p.hot ? Math.max(0, 1 - age * 3) : 0; // a puff from the lighting glows orange at first
  const fade = Math.min(1, age * (look === S ? 10 : 60)) * (1 - t) ** 1.5; // the newer smoke starts at the flame
  const [r, g, b] = look.colour, k = p.shade;
  smoke.add(x, y, z, size, r * k + heat * 0.08, g * k - heat * 0.12, b * k - heat * 0.35, look.opacity * fade);
}

// The explosion itself: a lumpy fireball that swells and cools, a shockwave along the ground,
// chunks of wreckage thrown out trailing smoke, and a scorch mark where it was.
import * as THREE from 'three';
import { heightAt } from '../sim/terrain.js';

const LOBES = 6, CHUNKS = 40;
const HOT = new THREE.Color(0xfff2b8), MID = new THREE.Color(0xff6a14), COLD = new THREE.Color(0x4a1204);
const lerp = THREE.MathUtils.lerp;

export function createExplosion(world, effects) {
  const group = new THREE.Group();
  group.visible = false;
  world.add(group);

  const glow = (blending) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending, side: THREE.DoubleSide });
  const lobes = Array.from({ length: LOBES }, () => {
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), glow(THREE.AdditiveBlending));
    group.add(mesh);
    return { mesh, offset: new THREE.Vector3(), size: 1, delay: 0 };
  });
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), glow(THREE.AdditiveBlending));
  wave.rotation.x = -Math.PI / 2;
  group.add(wave);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: 0x050403, transparent: true, opacity: 0.7, depthWrite: false }));
  scorch.rotation.x = -Math.PI / 2;
  group.add(scorch);

  const chunkGeometry = new THREE.BoxGeometry(1, 1, 1);
  const chunkMaterials = [0x2a2a2c, 0x55595e, 0x8b949d].map((color) => new THREE.MeshLambertMaterial({ color }));
  const chunks = Array.from({ length: CHUNKS }, (_, i) => {
    const mesh = new THREE.Mesh(chunkGeometry, chunkMaterials[i % 3]);
    group.add(mesh);
    return { mesh, velocity: new THREE.Vector3(), spin: new THREE.Vector3(), resting: false, trail: 0 };
  });

  let age = -1;
  let ground = 0;
  const centre = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const axis = new THREE.Vector3();

  // at: where the jet hit, in the world's axes.
  function boom(at) {
    age = 0;
    centre.copy(at);
    ground = heightAt(-at.z, at.x);
    group.visible = true;
    for (const lobe of lobes) {
      lobe.offset.set((Math.random() - 0.5) * 16, Math.random() * 6, (Math.random() - 0.5) * 16);
      lobe.size = 14 + Math.random() * 14;
      lobe.delay = Math.random() * 0.25;
    }
    scorch.position.set(at.x, ground + 0.12, at.z);
    for (const chunk of chunks) {
      const size = 0.3 + Math.random() * 1.4;
      chunk.mesh.scale.set(size, size * 0.3, size * 0.6);
      chunk.mesh.position.copy(at);
      chunk.mesh.position.y += 1;
      const angle = Math.random() * Math.PI * 2, out = 8 + Math.random() * 45;
      chunk.velocity.set(Math.cos(angle) * out, 12 + Math.random() * 40, Math.sin(angle) * out);
      chunk.spin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14);
      chunk.resting = false;
      chunk.trail = 0;
      chunk.mesh.visible = true;
    }
  }

  function update(dt) {
    if (age < 0) return;
    age += dt;
    const heat = new THREE.Color();
    for (const lobe of lobes) {
      const t = Math.max(0, age - lobe.delay);
      lobe.mesh.visible = t > 0 && t < 2.2;
      if (!lobe.mesh.visible) continue;
      lobe.mesh.position.copy(centre).add(lobe.offset);
      lobe.mesh.position.y += t * 7; // the ball rises as it burns
      lobe.mesh.scale.setScalar(lobe.size * (1 - Math.exp(-t * 4)) * (1 + t * 0.25));
      const cool = Math.min(1, t / 1.6);
      heat.copy(HOT).lerp(MID, Math.min(1, cool * 2)).lerp(COLD, Math.max(0, cool * 2 - 1));
      lobe.mesh.material.color.copy(heat);
      lobe.mesh.material.opacity = 0.9 * (1 - t / 2.2);
    }
    wave.visible = age < 1;
    wave.position.set(centre.x, ground + 0.4, centre.z);
    wave.scale.setScalar(5 + 170 * (1 - Math.exp(-age * 4)));
    wave.material.opacity = 0.6 * (1 - age);

    for (const chunk of chunks) {
      if (chunk.resting) continue;
      chunk.velocity.y -= 9.81 * dt;
      const at = chunk.mesh.position.addScaledVector(chunk.velocity, dt);
      const spin = chunk.spin.length();
      chunk.mesh.quaternion.premultiply(turn.setFromAxisAngle(axis.copy(chunk.spin).divideScalar(spin), spin * dt));
      chunk.trail -= dt;
      if (chunk.trail <= 0 && age < 2.5) {
        chunk.trail = 0.07;
        effects.puff(at, { colour: 0x2b2724, size: 1.2, grow: 3, life: 2.5, alpha: 0.5, rise: 2 });
      }
      const floor = heightAt(-at.z, at.x) + 0.15;
      if (at.y < floor) { at.y = floor; chunk.resting = true; }
    }
  }

  function clear() {
    age = -1;
    group.visible = false;
  }

  return { boom, update, clear };
}

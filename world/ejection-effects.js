// Rocket smoke left in the sky, and the fire where the empty jet comes down.
import * as THREE from 'three';

const COUNT = 90;

export function createEjectionEffects(world) {
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const puffs = Array.from({ length: COUNT }, () => {
    const mesh = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    mesh.visible = false;
    world.add(mesh);
    return { mesh, age: 0, life: 0, size: 1, grow: 0, rise: 0, alpha: 1 };
  });
  let next = 0;
  let burning = null; // where the wreck is, in the world's coordinates
  let since = 0;

  function puff(at, { colour, size, grow, life, rise = 0, alpha = 0.8, spread = 0 }) {
    const p = puffs[next];
    next = (next + 1) % COUNT;
    p.mesh.position.copy(at);
    p.mesh.position.x += (Math.random() - 0.5) * spread;
    p.mesh.position.z += (Math.random() - 0.5) * spread;
    p.mesh.material.color.set(colour);
    Object.assign(p, { age: 0, life, size, grow, rise, alpha });
    p.mesh.scale.setScalar(size);
    p.mesh.visible = true;
  }

  function wreck(at) {
    burning = at.clone();
    since = 0;
    for (let i = 0; i < 14; i++) {
      puff(burning, { colour: i % 3 ? 0xff8a20 : 0xffd060, size: 8, grow: 30, life: 1 + Math.random(), rise: 8, alpha: 1, spread: 30 });
    }
  }

  function update(dt) {
    if (burning) {
      since += dt;
      if (since > 0.25) {
        since = 0;
        puff(burning, { colour: 0x25211e, size: 6, grow: 5, life: 9, rise: 14, alpha: 0.75, spread: 6 });
        puff(burning, { colour: 0xff7a18, size: 5, grow: 2, life: 0.6, rise: 6, alpha: 1, spread: 8 });
      }
    }
    for (const p of puffs) {
      if (!p.mesh.visible) continue;
      p.age += dt;
      if (p.age > p.life) { p.mesh.visible = false; continue; }
      p.mesh.scale.setScalar(p.size + p.grow * p.age);
      p.mesh.position.y += p.rise * dt;
      p.mesh.material.opacity = p.alpha * (1 - p.age / p.life);
    }
  }

  function clear() {
    burning = null;
    for (const p of puffs) p.mesh.visible = false;
  }

  return { puff, wreck, update, clear, burning: () => !!burning };
}

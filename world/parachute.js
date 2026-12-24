// The parachute over the pilot's head: orange and white panels and the lines down to the
// shoulders. Coordinates are the pilot's, with the eye at the origin.
import * as THREE from 'three';

const RADIUS = 3.6, TOP = 6.4, GORES = 16;

export function createParachute() {
  const group = new THREE.Group();
  const cloth = new THREE.Group();
  group.add(cloth);
  for (let i = 0; i < GORES; i++) {
    const gore = new THREE.SphereGeometry(RADIUS, 4, 8, (i / GORES) * Math.PI * 2, (Math.PI * 2) / GORES, 0, 1.25);
    cloth.add(new THREE.Mesh(gore, new THREE.MeshLambertMaterial({
      color: i % 2 ? 0xf2f2ea : 0xf26a1b, emissive: i % 2 ? 0x333330 : 0x3a1704, side: THREE.DoubleSide,
    })));
  }
  cloth.scale.y = 0.75;
  cloth.position.y = TOP - RADIUS * 0.75;

  // Lines from the edge of the cloth to two risers, one over each shoulder.
  const points = [];
  const rim = RADIUS * Math.sin(1.25);
  const rimY = cloth.position.y + RADIUS * 0.75 * Math.cos(1.25);
  for (let i = 0; i < GORES; i++) {
    const a = (i / GORES) * Math.PI * 2;
    const x = -Math.cos(a) * rim, z = Math.sin(a) * rim;
    points.push(x, rimY, z, Math.sign(x || 1) * 0.3, 0.45, 0.2);
  }
  for (const side of [-1, 1]) points.push(side * 0.3, 0.45, 0.2, side * 0.13, -0.3, 0.24);
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  group.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x222222 })));

  // full: 0 packed, 1 open. collapse: 0 up, 1 fallen. time: for the sway.
  function set(full, collapse, time) {
    group.visible = full > 0 && collapse < 1;
    // It fills from a thin streamer, overshoots and settles.
    const wide = 0.12 + 0.88 * full + 0.18 * Math.sin(Math.PI * Math.max(0, full - 0.5) * 2);
    cloth.scale.set(wide, 0.75 * (1.6 - 0.6 * full), wide);
    group.scale.y = 1 - 0.8 * collapse;
    group.rotation.set(0.04 * Math.sin(time * 1.1) + collapse * 1.3, 0, 0.05 * Math.sin(time * 1.7));
  }

  return { group, set };
}

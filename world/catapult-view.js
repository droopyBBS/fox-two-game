// The moving parts of the catapult you launch from: the jet blast deflector that rises behind the jet,
// its rams, and the shuttle running down the track. Looks only. Drawn in the ship's own measures
// (x forward, y up, z starboard), over the deflector painted on the deck (carrier-deck-picture.js).
import * as THREE from 'three';
import { CARRIER, CATAPULT, DEFLECTOR } from '../config/carrier.js';

const { hinge, length, width, angle, seconds, lowerAfter } = DEFLECTOR;
const RAD = Math.PI / 180;
const THICK = 0.14;
const RAMS = [-3.2, 3.2]; // metres either side of the middle

function picture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: texture });
}

// The face that takes the exhaust (towards the jet when raised): six water-cooled panels, scorched.
const face = () => picture(512, 256, (g, w, h) => {
  g.fillStyle = '#44484b';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '15,16,17' : '150,152,150'},${0.05 + Math.random() * 0.16})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
  }
  // Soot and heat tint where the nozzle points.
  const soot = g.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.4);
  soot.addColorStop(0, 'rgba(8,7,6,0.8)');
  soot.addColorStop(0.45, 'rgba(70,45,30,0.35)');
  soot.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = soot;
  g.fillRect(0, 0, w, h);
  for (let p = 0; p <= 6; p++) { g.fillStyle = '#17191b'; g.fillRect((p * w) / 6 - 2, 0, 4, h); }
  for (let y = 24; y < h; y += 36) { g.fillStyle = 'rgba(12,13,14,0.55)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(170,174,172,0.25)'; g.fillRect(0, y + 2, w, 1); }
  g.fillStyle = 'rgba(190,192,188,0.45)';
  for (let x = 14; x < w; x += 28) for (let y = 10; y < h; y += 36) g.fillRect(x, y, 3, 3); // bolts
  g.strokeStyle = '#b79a35'; g.lineWidth = 9; g.strokeRect(4, 4, w - 8, h - 8);
});

// The back: stiffening ribs, and black and yellow along the top edge.
const back = () => picture(512, 256, (g, w, h) => {
  g.fillStyle = '#565c61';
  g.fillRect(0, 0, w, h);
  for (let x = 20; x < w; x += 42) { g.fillStyle = '#3b4044'; g.fillRect(x, 0, 12, h); g.fillStyle = '#737a7f'; g.fillRect(x, 0, 2, h); }
  g.fillStyle = '#3b4044'; g.fillRect(0, h * 0.45, w, 14);
  for (const y of [0, h - 20]) for (let x = -20; x < w; x += 40) {
    g.fillStyle = '#c4a430';
    g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + 20, y); g.lineTo(x + 40, y); g.lineTo(x + 20, y + 20); g.fill();
  }
});

export function createCatapultView(world) {
  const ship = new THREE.Group(); // the ship's place and turn, as world/carrier.js
  ship.position.set(CARRIER.east, 0, -CARRIER.north);
  ship.rotation.y = Math.PI;
  world.add(ship);

  const edge = new THREE.MeshLambertMaterial({ color: 0x35393d });
  const panel = new THREE.Group();
  panel.position.set(hinge, CARRIER.deckHeight + 0.02, CATAPULT.lane);
  // Box faces: +x, -x, top (takes the exhaust), bottom (the back), +z, -z.
  const slab = new THREE.Mesh(new THREE.BoxGeometry(length, THICK, width), [edge, edge, face(), back(), edge, edge]);
  // Turn the two big faces' pictures so their width runs across the ship.
  for (const material of slab.material.slice(2, 4)) { material.map.center.set(0.5, 0.5); material.map.rotation = Math.PI / 2; }
  slab.position.set(-length / 2, THICK / 2, 0);
  panel.add(slab);
  ship.add(panel);

  const steel = new THREE.MeshLambertMaterial({ color: 0xaab0b4 });
  const sleeve = new THREE.MeshLambertMaterial({ color: 0x2f3336 });
  const tube = (radius, material) => new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), material);
  const foot = new THREE.Vector3(), top = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const rams = RAMS.map((z) => {
    const rod = tube(0.07, steel), barrel = tube(0.13, sleeve);
    ship.add(rod, barrel);
    return { z, rod, barrel };
  });

  const shuttle = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.3), sleeve);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), steel);
  block.position.y = 0.07;
  hook.position.set(-0.2, 0.19, 0);
  shuttle.add(block, hook);
  ship.add(shuttle);

  let raised = 0; // 0 flat, 1 fully up

  function place(part, from, to, share, out) {
    way.subVectors(to, from);
    part.scale.y = way.length() * share;
    part.position.copy(from).addScaledVector(way, out + share / 2);
    part.quaternion.setFromUnitVectors(up, way.normalize());
  }

  // c: the catapult's status, or null when this flight did not start on it (everything lies hidden).
  function update(c, dt) {
    const wanted = c && !(c.sinceShot > lowerAfter) ? 1 : 0;
    raised = c ? Math.min(1, Math.max(0, raised + (wanted ? dt : -dt) / seconds)) : 0;
    const eased = raised * raised * (3 - 2 * raised);
    const a = angle * eased * RAD;
    panel.visible = raised > 0;
    panel.rotation.z = -a; // the aft edge goes up
    for (const ram of rams) {
      const reach = length * 0.62;
      top.set(hinge - reach * Math.cos(a), CARRIER.deckHeight + reach * Math.sin(a), CATAPULT.lane + ram.z);
      foot.set(hinge - length - 0.3, CARRIER.deckHeight, CATAPULT.lane + ram.z);
      ram.rod.visible = ram.barrel.visible = raised > 0.02;
      place(ram.barrel, foot, top, 0.6, 0);
      place(ram.rod, foot, top, 0.5, 0.5);
    }
    shuttle.visible = !!c;
    shuttle.position.set(CATAPULT.start + (c?.along ?? 0), CARRIER.deckHeight, CATAPULT.lane);
  }
  update(null, 0);

  return { update };
}

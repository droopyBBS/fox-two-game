// The A-10's two turning fans, down the intakes. Slow (starting, running down): the blades
// themselves turn. Faster: a blurred disc in the blades' own greys takes over, with soft uneven
// streaks going round; finer ones at idle that fade away towards full throttle. The speeds are
// a10/fan-spin.js; the shapes a10/fan-parts.js. Both engines are the same way round.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { createSolids } from '../cockpit/parts.js';
import { bladePieces, bladeShade, spinnerPieces, boltPieces } from './fan-parts.js';
import { createFanSpin } from './fan-spin.js';

const INNER = 0.226, OUTER = 0.556, TAU = Math.PI * 2;

// A square picture of the disc: paint(share of the way out 0..1, angle) gives [r, g, b, a].
function picture(paint, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size * 2 - 1, y = 1 - (j + 0.5) / size * 2;
      const out = (Math.hypot(x, y) * OUTER - INNER) / (OUTER - INNER);
      image.data.set(paint(Math.min(1, Math.max(0, out)), Math.atan2(y, x)), (j * size + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The blades smeared into one another: their average grey at each distance from the middle.
function smeared(out) {
  const sum = [0, 0, 0];
  for (let i = 0; i < 10; i++) bladeShade(out, (i + 0.5) / 10).forEach((c, k) => { sum[k] += c / 10; });
  // A trace of soft rings (more would look like a still target), and the duct's shadow round the tips.
  const ring = 1 + 0.012 * Math.sin(out * 17 + 1.3);
  const rim = out > 0.9 ? 1 - (out - 0.9) * 3 : 1;
  return [...sum.map((c) => c * 1.02 * ring * rim), 255];
}
// Streaks: a few broad, uneven pale and dark sectors, winding gently as they go out, so the turning
// can be seen. [times round, strength, winding, start, unevenness from hub to tip]. See-through.
function streaks(waves) {
  return (out, angle) => {
    let v = 0;
    for (const [n, size, twist, start, rings] of waves) v += size * Math.sin(n * angle + twist * out + start) * (0.8 + 0.2 * Math.sin(rings * out + start * 3));
    const fade = Math.min(1, out * 6, (1 - out) * 7);
    const tone = v > 0 ? 205 : 0;
    return [tone, tone, tone, Math.min(1, Math.abs(v)) * fade * 255];
  };
}

function discMaterial(map) {
  return new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
}
// Facing forward (-z), so the daylight falls on it as on the blades.
function discMesh(material, z, order) {
  const geometry = new THREE.RingGeometry(INNER, OUTER, 48, 1);
  geometry.rotateY(Math.PI);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = z;
  mesh.renderOrder = order; // before the canopy glass and other see-through things
  mesh.visible = false;
  return mesh;
}
const merged = (list, material) => {
  const solids = createSolids();
  for (const { geometry, colour } of list) solids.add(geometry, colour);
  return solids.mesh(material);
};

export function createA10Fans() {
  const e = A10.engine, group = new THREE.Group();
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  // The bolts stand in front of the disc, so they fade out as it comes in.
  const boltPaint = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
  const blades = merged(bladePieces(), paint);
  const bolts = merged(boltPieces(), boltPaint);
  bolts.renderOrder = -0.5;
  const spinner = merged(spinnerPieces(), paint);
  const base = discMaterial(picture(smeared));
  const broad = discMaterial(picture(streaks([[1, 0.3, 1.4, 0, 5], [2, 0.2, 1.9, 2.1, 7], [3, 0.05, -2.5, 4.4, 9]])));
  const fine = discMaterial(picture(streaks([[4, 0.09, 3, 1, 11], [5, 0.08, -4, 3, 17], [6, 0.06, 6, 5, 23]])));

  const fans = [-1, 1].map((side, i) => {
    const fan = new THREE.Group();
    fan.position.set(side * e.x, e.y - COCKPIT.railDrop, e.nacelle[0][0] + e.fanDepth); // lowered with the outside
    const rotor = new THREE.Group();
    const one = blades.clone(), nose = spinner.clone(), eight = bolts.clone();
    rotor.add(one, nose, eight);
    const smear = discMesh(base, -0.062, -3), wide = discMesh(broad, -0.066, -2), thin = discMesh(fine, -0.07, -1);
    fan.add(rotor, smear, wide, thin);
    group.add(fan);
    return { rotor, one, eight, smear, wide, thin, offset: i * 2.3 }; // the two are never in step
  });

  const spin = createFanSpin();
  let engine = null; // the start state (sim/engine-start.js), for the RPM

  function update(power, dt) {
    spin.update(engine ? engine.spool() : 0, power, dt);
    const s = spin.state;
    base.opacity = s.blur;
    boltPaint.opacity = 1 - s.blur;
    broad.opacity = s.streak;
    fine.opacity = s.fine;
    for (const f of fans) {
      f.rotor.rotation.z = s.rotor + f.offset;
      f.one.visible = f.eight.visible = s.blur < 1;
      f.smear.visible = s.blur > 0;
      f.wide.visible = s.streak > 0.01;
      f.thin.visible = s.fine > 0.01;
      f.wide.rotation.z = (s.disc + f.offset) % TAU;
      f.thin.rotation.z = (s.disc + f.offset + 1) % TAU;
    }
  }
  return { group, update, setEngine: (startup) => { engine = startup; } };
}

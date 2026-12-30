// The flame and glow at the gun port while the cannon fires. Rides on the aircraft (the plane
// group). Fixed shapes, all outboard of the skin so nothing shows inside the cockpit; no light
// is added to the scene.
import * as THREE from 'three';
import { GUN } from '../config/gun.js';
import { createFlicker } from './muzzle-flicker.js';
import { airframe } from '../sim/airframe.js';
import { createBillboards } from './billboards.js';
import { noise } from '../sim/replay-noise.js';

const material = () => new THREE.MeshBasicMaterial({
  vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
});

// A strip of triangles between rows of points. Adding light, so black is invisible.
function sheet(rows, colours) {
  const n = rows[0].length, index = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < n - 1; i++) {
      const a = r * n + i, b = a + n;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours.flat(2), 3));
  g.setIndex(index);
  return g;
}

// The screen brightens dim colours (linear to sRGB), so fades are steep here to look soft there.

// One blade of the flame: pointing forward (-z), bright down the middle, fading at the edges and tip.
// across: 0 for a blade that lies flat, 1 for one that stands up.
function blade(across) {
  const F = GUN.flash, core = new THREE.Color(F.core), body = new THREE.Color(F.colour);
  // [share of the length, share of the width, colour down the middle]
  const shape = [[0, 0.15, body.clone().multiplyScalar(0.3)], [0.15, 0.8, core], [0.3, 1, core],
    [0.6, 0.7, body.clone().multiplyScalar(0.45)], [1, 0.1, new THREE.Color(0)]];
  // [where across the width, share of the middle's brightness]
  const edges = [[-1, 0], [-0.5, 0.18], [0, 1], [0.5, 0.18], [1, 0]];
  const rows = shape.map(([along, wide]) => edges.map(([side]) => {
    const p = [-F.lean * along, 0, -F.length * along]; // the tip leans away from the body
    p[across] += side * wide * F.width;
    return p;
  }));
  return sheet(rows, shape.map(([, , c]) => edges.map(([, share]) => c.clone().multiplyScalar(share).toArray())));
}

// A soft round glow facing out to the side, with no rim to be seen. fade: how fast it dies away outwards.
function disc(radius, strength, fade) {
  const F = GUN.flash, sides = 24, rings = 8;
  const middle = new THREE.Color(F.glowColour).multiplyScalar(strength);
  const shares = Array.from({ length: rings + 1 }, (_, i) => i / rings);
  const rows = shares.map((r) => Array.from({ length: sides + 1 }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return [0, Math.sin(a) * r * radius, -Math.cos(a) * r * radius];
  }));
  return sheet(rows, shares.map((r) => Array(sides + 1).fill(middle.clone().multiplyScalar((1 - r) ** fade).toArray())));
}

export function createMuzzleFlash(plane) {
  const flicker = createFlicker();
  const group = new THREE.Group();
  group.visible = false;
  const paint = material(), haze = material();
  const flame = new THREE.Group();
  plane.add(group);
  let builtFor = null; // the jet whose gun the shapes are for
  let soft = null; // glows that always face you (GUN.flash.front), made when a gun first needs them

  // The shapes for the picked jet's gun (GUN.flash).
  function build() {
    if (builtFor === airframe()) return;
    builtFor = airframe();
    for (const o of [...group.children, ...flame.children]) if (o.material === paint || o.material === haze) o.geometry.dispose();
    group.clear();
    flame.clear();
    const F = GUN.flash; // a tight glow at the port, and a faint wide one that reaches above the canopy sill
    group.position.set(...F.at);
    flame.add(new THREE.Mesh(blade(0), paint), new THREE.Mesh(blade(1), paint));
    group.add(flame);
    if (F.front) { // a gun on the centre line is seen from all round, so flat discs would not do
      soft ??= createBillboards({ most: 2, additive: true, lumpy: false });
      group.add(soft.mesh);
    } else group.add(new THREE.Mesh(disc(F.glow, F.glowStrength, 3.3), haze), new THREE.Mesh(disc(F.spill, F.spillStrength, 2), haze)); // facing out to the side
  }

  // The facing glows for this flicker. Their colour goes to the screen as written, so no conversion.
  function glows(brightness) {
    const F = GUN.flash, c = new THREE.Color(F.glowColour).convertLinearToSRGB();
    soft.begin();
    soft.add(0, 0, 0, F.glow * 2, c.r, c.g, c.b, F.glowStrength * brightness);
    soft.add(0, F.lift, 0, F.spill * 2, c.r, c.g, c.b, F.spillStrength); // the wide one holds still: easier on the eyes
    soft.end();
  }
  build();
  let held = false; // the replay says how it looks

  function draw(look) {
    group.visible = look.lit;
    if (!look.lit) return;
    paint.opacity = haze.opacity = look.strength;
    flame.scale.z = look.length;
    flame.rotation.z = look.roll;
    if (GUN.flash.front) glows(look.strength);
  }

  return {
    fire: flicker.fire,
    update(dt) { if (!held) draw(flicker.frame(dt)); },
    // The flash as the replay shows it at its moment t, until the next restart.
    hold(on, t) {
      held = true;
      draw(flicker.still(on, (i) => noise(t, i)));
    },
    clear() { build(); flicker.reset(); held = false; group.visible = false; }, // called at every restart, so after a jet change
  };
}

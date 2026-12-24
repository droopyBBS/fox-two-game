// What the Su-27 pilot holds or pulls: the centre stick with its grey-blue grip, the two
// throttles, the gear handle and the canopy handle. Same interfaces as the other jets' (see
// su27/cockpit.js). Shapes from photos of the real ones.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SWITCHES } from '../config/switches.js';
import { TOP } from '../config/su27-layout.js';
import { createSolids, block, cylinder, rounded, tube } from '../cockpit/parts.js';
import { rod } from './rod.js';
import { canvas2d } from './canvas.js';

const HEAD = 0xaab6bc, KNURL = 0x191a1b, BLACK = 0x101113, METAL = 0x8a9096, RED = 0xc0281e, CREAM = 0xd8d2bc, COLUMN = 0x8fa3ab;

// The grip lies between 0.09 and 0.19 above the pivot, where the gloved hand closes: a knurled
// black handle leaning forward, under a fat pale head with the red release button.
export function createSu27Stick() {
  const { stick } = COCKPIT;
  const stickPivot = new THREE.Group();
  stickPivot.position.set(stick.x, stick.y - 0.065, stick.z);
  const base = createSolids();
  rod(base, [0, -0.36, -0.03], [0, -0.06, -0.02], 0.026, COLUMN, 14);
  rod(base, [0, -0.06, -0.02], [0, 0.06, 0.004], 0.022, COLUMN, 14);
  base.add(new THREE.SphereGeometry(0.027, 12, 10), COLUMN, [0, -0.06, -0.02]);
  for (let i = 0; i < 6; i++) base.add(cylinder(0.035 + i * 0.008, 0.045 + i * 0.008, 0.016, 18), BLACK, [0, -0.255 - i * 0.017, -0.027]); // the gaiter
  base.add(cylinder(0.026, 0.026, 0.026, 14), METAL, [0, 0.05, 0.002]);
  base.add(tube([[0.016, 0.12, -0.03], [0.027, 0.07, -0.038], [0.02, 0.0, -0.03]], 0.004), METAL); // the brake lever
  base.add(cylinder(0.0085, 0.0085, 0.012, 14), RED, [-0.008, 0.2, 0.031], [1.25, 0, 0]);       // weapon release
  base.add(cylinder(0.004, 0.004, 0.008, 10), 0xffffff, [-0.008, 0.202, 0.038], [1.25, 0, 0]);
  base.add(cylinder(0.011, 0.012, 0.01, 16), CREAM, [0.017, 0.205, 0.028], [1.25, 0, 0]);        // the ribbed hat
  base.add(cylinder(0.011, 0.013, 0.014, 16), BLACK, [-0.012, 0.17, 0.033], [1.45, 0, 0]);       // the thumb slew control
  base.add(cylinder(0.007, 0.007, 0.006, 12), METAL, [-0.012, 0.171, 0.042], [1.45, 0, 0]);
  base.add(block(0.008, 0.02, 0.008), 0x7a3b26, [0.019, 0.162, 0.028]);                           // Д.БОЙ / Б.БОЙ slide
  stickPivot.add(base.mesh());
  const grip = createSolids();
  grip.add(cylinder(0.019, 0.022, 0.1, 14), KNURL, [0, 0.108, 0.001], [0.05, 0, 0]);
  for (let i = 0; i < 8; i++) grip.add(new THREE.TorusGeometry(0.0212 - i * 0.0003, 0.0016, 6, 18), KNURL, [0, 0.07 + i * 0.011, 0.001], [Math.PI / 2, 0, 0]);
  grip.add(rounded(0.062, 0.05, 0.052, 0.016), HEAD, [-0.004, 0.18, 0.002], [0.12, 0, 0]);
  grip.add(rounded(0.04, 0.038, 0.048, 0.014), HEAD, [0.004, 0.152, 0.004]);
  grip.add(rounded(0.034, 0.034, 0.044, 0.012), HEAD, [-0.032, 0.184, -0.006], [0, 0.2, 0]);
  const stickGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  stickPivot.add(grip.mesh(stickGrip));
  return { stickPivot, stickGrip };
}

// Two throttle grips side by side on their arms, moved as one, in slots in the left console.
export function createSu27Throttle() {
  const { throttle, throttleTravel } = COCKPIT;
  const lever = new THREE.Group();
  lever.position.set(throttle.x, throttle.y, throttle.z);
  const arms = createSolids(), grips = createSolids();
  for (const x of [-0.024, 0.024]) {
    arms.add(block(0.008, 0.095, 0.028), METAL, [x, -0.036, 0.014]);
    grips.add(rounded(0.042, 0.062, 0.07, 0.022), 0x1d1f21, [x, 0.03, 0]);
    arms.add(rounded(0.03, 0.012, 0.02, 0.004), 0x55606a, [x, 0.062, -0.012]);
    for (let i = 0; i < 6; i++) grips.add(rounded(0.0435, 0.0635 - Math.abs(i - 2.5) * 0.002, 0.004, 0.0018), 0x34383b, [x, 0.03, -0.022 + i * 0.009]); // knurled bands
    arms.add(rounded(0.038, 0.05, 0.008, 0.003), METAL, [x, 0.03, -0.037]);
    arms.add(cylinder(0.005, 0.005, 0.004, 10), BLACK, [x, 0.03, -0.042], [Math.PI / 2, 0, 0]);
  }
  arms.add(cylinder(0.01, 0.01, 0.012, 12), RED, [-0.047, 0.035, 0.01], [0, 0, Math.PI / 2]); // radio
  arms.add(block(0.01, 0.016, 0.022), CREAM, [0.048, 0.04, 0.012]);                               // speed brake switch
  arms.add(cylinder(0.008, 0.008, 0.012, 12), METAL, [0.048, 0.018, -0.012], [0, 0, Math.PI / 2]);
  lever.add(arms.mesh());
  const throttleGrip = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(grips.mesh(throttleGrip));
  const box = createSolids({ shade: true });
  for (const x of [-0.024, 0.024]) box.add(block(0.014, 0.004, throttleTravel + 0.09), BLACK, [throttle.x + x, TOP + 0.002, throttle.z]);
  for (const x of [-0.048, 0, 0.048]) box.add(block(0.009, 0.016, throttleTravel + 0.09), 0x4d5e63, [throttle.x + x, TOP + 0.008, throttle.z]);
  return { lever, throttleGrip, housing: box.mesh() };
}

// The gear handle on the panel's lower left: a black arm with a white wheel for a knob (red while
// the wheels travel). The wheels' lamps are in the picture beside it (indicators.js).
export function createSu27GearLever() {
  const { plate: at, pivot = [0, 0, 0] } = COCKPIT.gear;
  const group = new THREE.Group();
  group.position.set(at.x, at.y, at.z);
  const slot = createSolids();
  slot.add(block(0.016, 0.115, 0.004), BLACK, [0, 0, 0.001]);
  group.add(slot.mesh());
  const lever = new THREE.Group();
  lever.position.set(...pivot);
  const stem = createSolids();
  stem.add(block(0.012, 0.014, 0.05), BLACK, [0, 0, 0.026]);
  lever.add(stem.mesh());
  const wheel = createSolids();
  wheel.add(cylinder(0.022, 0.022, 0.012, 22), 0xe4e4dc, [0, 0, 0.055], [0, 0, Math.PI / 2]);
  wheel.add(new THREE.TorusGeometry(0.022, 0.0035, 8, 24), 0xc8c8c0, [0, 0, 0.055], [0, Math.PI / 2, 0]);
  wheel.add(cylinder(0.006, 0.006, 0.02, 10), METAL, [0, 0, 0.055], [0, 0, Math.PI / 2]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  lever.add(wheel.mesh(knob));
  group.add(lever);
  let down = 0; // 0 handle up, 1 handle down
  function update({ gear, selected, inReach, powered = true, dt }) {
    down += THREE.MathUtils.clamp((selected ? 1 : 0) - down, -dt / 0.2, dt / 0.2);
    lever.rotation.x = 0.55 * (2 * down - 1); // up swings the knob up
    const moving = Math.abs(gear - (selected ? 1 : 0)) > 0.001;
    knob.emissive.set(moving && powered ? 0xb01810 : inReach ? 0x1f6f2a : 0x000000);
  }
  return { group, update };
}

// The canopy handle up on the right sill. Back (up) is open.
export function createSu27CanopyLever() {
  const [x, y, z] = SWITCHES.find((s) => s.id === 'canopy').at;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const pivot = new THREE.Group();
  pivot.position.x = 0.04;
  const stem = createSolids();
  rod(stem, [0, 0, 0], [-0.04, 0, 0], 0.006, METAL);
  pivot.add(stem.mesh());
  const solids = createSolids();
  solids.add(rounded(0.02, 0.022, 0.048, 0.008), 0xb9c4c8, [-0.045, 0, 0]);
  const knob = new THREE.MeshLambertMaterial({ vertexColors: true });
  pivot.add(solids.mesh(knob));
  group.add(pivot);
  const plate = canvas2d(192, 48);
  plate.g.fillStyle = '#17191b';
  plate.g.fillRect(0, 0, 192, 48);
  plate.g.fillStyle = '#e8ebe6';
  plate.g.font = 'bold 30px sans-serif';
  plate.g.textAlign = 'center';
  plate.g.textBaseline = 'middle';
  plate.g.fillText('ФОНАРЬ', 96, 25);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.013), new THREE.MeshBasicMaterial({ map: plate.map }));
  label.position.set(-0.004, -0.032, 0.02);
  label.rotation.y = -Math.PI / 2;
  group.add(label);
  function update(selectedOpen, inReach) {
    pivot.rotation.z = selectedOpen ? -0.45 : 0.45;
    knob.emissive.set(inReach ? 0x2f8f3a : 0x000000);
  }
  return { group, update };
}

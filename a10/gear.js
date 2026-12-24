// The A-10's landing gear: a nose leg set to the right of the gun, folding forward into the nose,
// and two main legs with fat wheels that fold forward into the wing pods, where the wheels stay half
// showing. Same interface as the other jets' gear: { group, update(t) }, t from 0 (up) to 1 (down).
// The tyres stand on the same ground as the physics wheels (which are still the F-16's).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { A10 } from '../config/a10-model.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { rod } from './shapes.js';

const TYRE = 0x141518, HUB = 0xb9bfc4, STRUT = 0xc3c8cc, DOOR = 0x888f97;
const ACROSS = [0, 0, Math.PI / 2];

export function createA10Gear() {
  const G = A10.gear;
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const ground = (z) => G.groundY + G.groundSlope * (z - 0.9);

  // A leg hanging from its pivot with a wheel at the bottom. door: its panel's x offset.
  function leg(x, at, door) {
    const length = at.pivotY - ground(at.z) - at.wheel;
    const s = createSolids();
    const hub = door ? 0 : at.width / 2 + 0.06; // the nose wheel sits beside its strut (a single fork)
    s.add(cylinder(0.075, 0.075, length * 0.55, 12), STRUT, [-hub, -length * 0.27, 0]);
    s.add(cylinder(0.045, 0.045, length * 0.62, 12), HUB, [-hub, -length * 0.69, 0]);
    s.add(cylinder(0.035, 0.035, at.width + 0.1, 8), STRUT, [-hub / 2, -length, 0], ACROSS);
    s.add(cylinder(at.wheel, at.wheel, at.width, 28), TYRE, [0, -length, 0], ACROSS);
    s.add(cylinder(at.wheel * 0.52, at.wheel * 0.52, at.width + 0.02, 18), HUB, [0, -length, 0], ACROSS);
    s.add(cylinder(at.wheel * 0.16, at.wheel * 0.16, at.width + 0.06, 10), STRUT, [0, -length, 0], ACROSS);
    rod(s, [-hub, -length * 0.45, 0], [-hub, -0.02, -length * 0.55], 0.035, STRUT); // the drag brace
    if (door) s.add(block(0.025, length * 0.6, at.wheel * 1.1), DOOR, [door, -length * 0.3, 0.05]);
    const mesh = s.mesh(material);
    mesh.position.set(x, at.pivotY, at.z);
    group.add(mesh);
    return mesh;
  }

  const nose = leg(G.nose.x, G.nose, 0);
  const mains = [-1, 1].map((side) => leg(side * A10.pod.x, G.main, side * 0.24));

  // The nose wheel doors, hanging open while the gear is out.
  const doors = createSolids();
  for (const x of [G.nose.x - 0.3, G.nose.x + 0.2]) doors.add(block(0.02, 0.34, 0.9), DOOR, [x, -1.86, G.nose.z - 0.5]);
  const noseDoors = doors.mesh(material);
  noseDoors.userData.staysOnJet = true; // not torn off with the legs (world/wing-debris.js)
  group.add(noseDoors);

  function update(t) {
    const legs = THREE.MathUtils.smoothstep(t, 0.1, 1);
    // A positive turn about x swings a hanging leg forward and up.
    nose.rotation.x = G.nose.fold * (1 - legs);
    nose.visible = legs > 0.02; // inside the nose when stowed
    noseDoors.visible = t > 0.02;
    for (const main of mains) {
      main.rotation.x = G.main.fold * (1 - legs);
      main.position.y = G.main.pivotY - G.main.drop * (1 - legs); // the stowed wheel clears the wing's top
    }
  }
  update(0);
  return { group, update, mains }; // mains: left, right (a10/cockpit.js hides a lost one)
}

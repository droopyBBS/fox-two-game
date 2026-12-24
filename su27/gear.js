// The Su-27's landing gear: a single nose wheel with its mud guard, folding forward under the
// cockpit, and one big wheel on each main leg, which swings forward into the wing root and turns
// flat on the way. Same interface as the other jets' gear: { group, update(t), mains }, t from 0
// (up) to 1 (down).
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { SU27 } from '../config/su27-model.js';
import { createSolids, block, cylinder } from '../cockpit/parts.js';
import { rod } from './rod.js';

const TYRE = 0x141518, HUB = 0x5f7f6a, STRUT = 0xb9bec2;
const ACROSS = [0, 0, Math.PI / 2];

export function createSu27Gear() {
  const G = SU27.gear;
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  // A leg hanging from its pivot, its wheel (a mesh of its own) at the bottom.
  function leg(x, at, side) {
    const length = at.pivotY - G.groundY - at.wheel;
    const hinge = new THREE.Group();
    hinge.position.set(x, at.pivotY, at.z);
    const s = createSolids();
    const off = side * (at.width / 2 + 0.07); // the strut sits inboard of a main wheel
    const beside = side ? -off : 0;
    s.add(cylinder(0.095, 0.095, length * 0.55, 12), STRUT, [beside, -length * 0.27, 0]);
    s.add(cylinder(0.055, 0.055, length * 0.6, 12), STRUT, [beside, -length * 0.7, 0]);
    s.add(cylinder(0.05, 0.05, Math.abs(off) + 0.1, 8), STRUT, [beside / 2, -length, 0], ACROSS);
    rod(s, [beside, -length * 0.5, 0], [beside, -0.03, -length * 0.55], 0.045, STRUT); // drag brace
    if (side) s.add(block(0.03, length * 0.55, 0.7), SU27.paint.belly, [side * 0.22, -length * 0.3, 0.05]);
    hinge.add(s.mesh(material));
    const w = createSolids();
    w.add(cylinder(at.wheel, at.wheel, at.width, 28), TYRE, [0, 0, 0], ACROSS);
    w.add(cylinder(at.wheel * 0.55, at.wheel * 0.55, at.width + 0.02, 18), HUB, [0, 0, 0], ACROSS);
    w.add(cylinder(at.wheel * 0.18, at.wheel * 0.18, at.width + 0.07, 10), STRUT, [0, 0, 0], ACROSS);
    if (!side) { // the mud guard behind and over the nose wheel
      w.add(block(at.width + 0.1, 0.03, 0.42), STRUT, [0, at.wheel * 0.75, at.wheel * 0.85], [0.75, 0, 0]);
    }
    const wheel = w.mesh(material);
    wheel.position.y = -length;
    hinge.add(wheel);
    group.add(hinge);
    return { hinge, wheel };
  }

  const nose = leg(0, G.nose, 0);
  const mains = [-1, 1].map((side) => leg(side * G.main.x, G.main, side));

  // The nose wheel doors, hanging open while the gear is out.
  const doors = createSolids();
  for (const x of [-0.24, 0.24]) doors.add(block(0.02, 0.36, 1.1), SU27.paint.belly, [x, -1.9, G.nose.z - 0.55]);
  const noseDoors = doors.mesh(material);
  noseDoors.userData.staysOnJet = true; // not torn off with the legs (world/wing-debris.js)
  group.add(noseDoors);

  function update(t) {
    const legs = THREE.MathUtils.smoothstep(t, 0.1, 1);
    // A positive turn about x swings a hanging leg forward and up.
    nose.hinge.rotation.x = G.nose.fold * (1 - legs);
    mains.forEach((m) => {
      m.hinge.rotation.x = G.main.fold * (1 - legs);
      m.wheel.rotation.y = (Math.PI / 2) * (1 - legs);
    });
    for (const l of [nose, ...mains]) l.hinge.visible = legs > 0.02; // inside the body when stowed
    noseDoors.visible = t > 0.02;
  }
  update(0);
  return { group, update, mains: mains.map((m) => m.hinge) }; // left, right
}

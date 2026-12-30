// You and your seat in the crash replay after ejecting, drawn as they were at any moment of the
// recording: the seat, your body and arms, the flame and its smoke, the parachute, and once dead,
// lying where you fell. The canopy leaves the jet and the pilot leaves its seat.
import * as THREE from 'three';
import { EJECTION as E } from '../config/ejection.js';
import { COCKPIT } from '../config/cockpit.js';
import { HANDLE_AT } from '../input/eject-handle.js';
import { createPilotArms } from '../cockpit/pilot-arms.js';
import { scatter } from '../sim/replay-missiles.js';
import { noise } from '../sim/replay-noise.js';
import { createFigure } from './ejection-figure.js';
import { createBillboards } from './billboards.js';
import { takeCockpit, throwHood } from './ejection-taken.js';

const UP = new THREE.Vector3(0, 1, 0);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const SMOKE = { every: 0.01, life: 2.5, after: 0.4 };

// Arms of their own, because yours are still in the jet: holding the handle, then the risers.
function createArms() {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.pilotDrop;
  const still = new THREE.Object3D(); // no stick or throttle to hold
  const arms = createPilotArms(group, still, still);
  const hands = (x, y, z) => Object.fromEntries([['left', -x], ['right', x]].map(([side, at]) =>
    [side, { position: new THREE.Vector3(at, y, z), aim: { quaternion: new THREE.Quaternion() } }]));
  const handle = hands(0.05, HANDLE_AT.y, HANDLE_AT.z + 0.04), risers = hands(0.14, -0.22, 0.2);
  return { group, pose: (hanging) => arms.update({}, hanging ? risers : handle) };
}

export function createReplayEjectionView(layer, plane) {
  let made = null; // built the first time it is wanted
  let taken = null; // the jet's own pilot and canopy, while the replay moves them

  function build() {
    if (made) return made;
    const figure = createFigure();
    const arms = createArms();
    figure.rig.add(arms.group);
    const root = new THREE.Group(); // at your eye, turned as the seat was
    const tip = new THREE.Group();  // falls over when you die
    tip.add(figure.rig);
    root.add(tip, figure.chute);
    const smoke = createBillboards({ most: 160 });
    layer.add(root, smoke.mesh);
    return (made = { figure, arms, root, tip, smoke });
  }

  const level = new THREE.Quaternion(), at = new THREE.Vector3();

  function cockpit(sincePull) {
    if (!taken) {
      const host = plane.children.find((c) => c.userData.pilot && c.userData.hood);
      if (!host) return;
      taken = takeCockpit(host);
    }
    throwHood(taken.hood, taken.home, Math.max(0, sincePull));
    taken.pilot.group.visible = sincePull < E.canopyDelay;
  }

  // The rocket's smoke: left where the bottom of the seat was.
  function trail(log, t, held) {
    const { smoke } = made;
    const fired = log.pulled() + E.canopyDelay, last = fired + E.rocket.seconds + SMOKE.after;
    const now = t + held;
    smoke.begin();
    for (let k = Math.ceil(Math.max(0, now - SMOKE.life - fired) / SMOKE.every); ; k++) {
      const when = fired + k * SMOKE.every;
      if (when > Math.min(t, last)) break;
      const then = log.read(when);
      if (!then) continue;
      const age = now - when, size = 0.6 + 5 * age;
      at.set(0, -3, 0).applyQuaternion(level.fromArray(then.turn));
      smoke.add(then.east + at.x + scatter(k) * 0.25, then.altitude + at.y, -then.north + at.z + scatter(k + 7) * 0.25,
        size, 0.85, 0.83, 0.8, 0.7 * (1 - age / SMOKE.life));
    }
    smoke.end();
  }

  return {
    // On the black screen, before the replay.
    prepare() { build().figure.fit(); },
    // log: sim/replay-seat.js. t: the recording's time. held: seconds the replay has stood at its end.
    draw(log, t, held) {
      const you = log.read(t);
      if (!you || log.pulled() === null) return;
      const { figure, arms, root, tip, smoke } = build();
      cockpit(you.sincePull);
      root.visible = you.sincePull >= E.canopyDelay;
      smoke.mesh.visible = true;
      trail(log, t, held);
      if (!root.visible) return;
      const dead = you.phase === 'killed';
      const e = { phase: you.phase, since: you.since + held, chute: you.chute };
      figure.fit();
      figure.pose(e, you.sincePull + held, noise(t + held, 5));
      arms.pose(e.phase === 'chute' && e.chute > 0.5 && e.since > 0.5);
      root.position.set(you.east, you.altitude, -you.north);
      root.quaternion.fromArray(you.turn);
      // Dead: you go down about your feet and lie there, on your side so the camera sees your length.
      const down = dead ? smooth(e.since / 0.7) : 0;
      root.quaternion.slerp(level.setFromAxisAngle(UP, -you.heading), down);
      const lie = down * Math.PI / 2;
      tip.rotation.z = lie;
      tip.position.set(-E.feet * Math.sin(lie), -E.feet * (1 - Math.cos(lie)) + 0.25 * down, 0);
    },
    reset() {
      taken?.restore();
      taken = null;
      if (made) made.root.visible = made.smoke.mesh.visible = false;
    },
  };
}

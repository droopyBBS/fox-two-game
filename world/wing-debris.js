// A wing that has snapped off: it leaves the jet with the jet's speed, tumbles through the air
// and lies where it lands. The jet's own wing mesh is hidden (cockpit.userData.wings).
import * as THREE from 'three';
import * as sim from '../sim/flight.js';
import { CG } from '../config/landing-gear.js';
import { heightAt } from '../sim/terrain.js';

const SIDES = [['left', 'wingL', -1], ['right', 'wingR', 1]];
const attitude = (s, out) => out.set(s[sim.Q2], -s[sim.Q3], -s[sim.Q1], s[sim.Q0]);

export function createWingDebris(plane, world) {
  const turn = new THREE.Quaternion();
  const step = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const box = new THREE.Box3();
  const falling = []; // { pivot, velocity, spin, resting }
  const gone = new Set();

  const wings = () => plane.children.find((child) => child.userData.wings)?.userData.wings;

  // Sets a copy of a part off from the jet. centre: its middle, in cockpit coordinates; kick: the push
  // it gets, in the jet's own axes.
  function launch(piece, centre, kick, aircraft) {
    const s = aircraft.state, r = sim.readings(aircraft);
    attitude(s, turn);
    piece.position.sub(centre); // so it turns about its own middle
    const pivot = new THREE.Group();
    pivot.add(piece);
    // Where that middle is in the world: the eye, then out along the jet's own axes.
    pivot.position.set(...CG).applyQuaternion(turn).negate()
      .add(axis.set(s[sim.E], s[sim.ALT], -s[sim.N])).add(centre.clone().applyQuaternion(turn));
    pivot.quaternion.copy(turn);
    world.add(pivot);
    falling.push({
      pivot, resting: false,
      velocity: new THREE.Vector3(r.track[1], r.climb, -r.track[0]).add(kick.applyQuaternion(turn)),
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(10),
    });
  }

  // Call after a step in which a wing may have come off. aircraft.surfaces says which.
  function snap(aircraft) {
    const mine = wings();
    if (!mine) return;
    for (const [name, flag, side] of SIDES) {
      if (aircraft.surfaces[flag] !== 1 || gone.has(name)) continue;
      gone.add(name);
      const wing = mine[name];
      box.setFromBufferAttribute(wing.geometry.attributes.position).getCenter(centre);
      launch(wing.clone(), centre.clone(), new THREE.Vector3(side * 6, 3, 0), aircraft);
      wing.visible = false;
    }
  }

  // Call when the gear has torn off, before the drawing has put it away.
  function snapGear(aircraft) {
    const gear = plane.children.find((child) => child.userData.wheels)?.userData.wheels.group;
    if (!gear || gone.has('gear')) return;
    gone.add('gear');
    const piece = gear.clone(true);
    for (const part of piece.children.filter((c) => c.userData.staysOnJet)) piece.remove(part); // the gear doors
    piece.visible = true;
    piece.updateMatrixWorld(true);
    box.setFromObject(piece).getCenter(centre);
    launch(piece, centre.clone(), new THREE.Vector3(0, -3, 5), aircraft);
  }

  function update(dt) {
    for (const piece of falling) {
      if (piece.resting) continue;
      piece.velocity.y -= 9.81 * dt;
      piece.velocity.multiplyScalar(1 - 0.05 * dt);
      const at = piece.pivot.position.addScaledVector(piece.velocity, dt);
      const speed = piece.spin.length();
      if (speed > 1e-4) piece.pivot.quaternion.premultiply(step.setFromAxisAngle(axis.copy(piece.spin).divideScalar(speed), speed * dt));
      const ground = heightAt(-at.z, at.x) + 0.3;
      if (at.y < ground) {
        at.y = ground;
        piece.resting = true;
      }
    }
  }

  function reset() {
    for (const piece of falling) world.remove(piece.pivot);
    falling.length = 0;
    gone.clear();
    const mine = wings();
    if (mine) mine.left.visible = mine.right.visible = true;
  }

  return { snap, snapGear, update, reset };
}

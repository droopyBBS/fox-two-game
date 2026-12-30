// A wing that has snapped off: it leaves the jet with the jet's speed, tumbles through the air
// and lies where it lands. The jet's own wing mesh is hidden (cockpit.userData.wings).
// Torn-off gear the same. Each loose piece's flight is recorded, so the crash replay shows the part
// on the jet until the moment it came off, then falling as it did (crash-flight.js add()).
import * as THREE from 'three';
import * as sim from '../sim/flight.js';
import { CG } from '../config/landing-gear.js';
import { heightAt } from '../sim/terrain.js';
import { createFallPath } from '../sim/replay-fall.js';

const SIDES = [['left', 'wingL', -1], ['right', 'wingR', 1]];
const attitude = (s, out) => out.set(s[sim.Q2], -s[sim.Q3], -s[sim.Q1], s[sim.Q0]);

export function createWingDebris(plane, world, timeline) {
  const turn = new THREE.Quaternion();
  const step = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const box = new THREE.Box3();
  const falling = []; // { pivot, velocity, spin, resting, born, age, track, wing }
  const gone = new Set();
  const tracks = Object.fromEntries(['left', 'right', 'gear'].map((part) => [part, timeline.track({ size: 10, quat: 3 })]));
  const row = new Float64Array(10); // place, turn, speed
  const floor = (x, z) => heightAt(-z, x) + 0.3;

  function write(piece) {
    const { position: p, quaternion: q } = piece.pivot;
    const v = piece.velocity;
    piece.track.write([p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z], piece.born + piece.age);
  }

  const wings = () => plane.children.find((child) => child.userData.wings)?.userData.wings;

  // Sets a copy of a part off from the jet. centre: its middle, in cockpit coordinates; kick: the push
  // it gets, in the jet's own axes.
  function launch(part, piece, centre, kick, aircraft, wing = null) {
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
    const thrown = {
      pivot, resting: false, wing, age: 0, track: tracks[part],
      born: timeline.event('partOff', { part }, { keep: true }).t,
      velocity: new THREE.Vector3(r.track[1], r.climb, -r.track[0]).add(kick.applyQuaternion(turn)),
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(10),
    };
    falling.push(thrown);
    write(thrown);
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
      launch(name, wing.clone(), centre.clone(), new THREE.Vector3(side * 6, 3, 0), aircraft, wing);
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
    launch('gear', piece, centre.clone(), new THREE.Vector3(0, -3, 5), aircraft);
  }

  function move(piece, dt) {
    piece.velocity.y -= 9.81 * dt;
    piece.velocity.multiplyScalar(1 - 0.05 * dt);
    const at = piece.pivot.position.addScaledVector(piece.velocity, dt);
    const speed = piece.spin.length();
    if (speed > 1e-4) piece.pivot.quaternion.premultiply(step.setFromAxisAngle(axis.copy(piece.spin).divideScalar(speed), speed * dt));
    const ground = floor(at.x, at.z);
    if (at.y < ground) {
      at.y = ground;
      piece.resting = true;
      piece.velocity.set(0, 0, 0);
    }
  }

  // Once a frame while the pieces fly on. record: the flight is still going on.
  function update(dt, record) {
    for (const piece of falling) {
      if (!piece.resting) move(piece, dt);
      piece.age += dt;
      if (record) write(piece);
    }
  }

  // Draws the jet and its loose pieces as they were at time t of the recording.
  // held: seconds the replay has stood at its end, during which a piece still in the air falls on.
  function show(t, held) {
    for (const piece of falling) {
      const off = t >= piece.born;
      piece.pivot.visible = off;
      if (piece.wing) piece.wing.visible = !off;
      if (!off || !piece.track.read(t, row)) continue;
      piece.pivot.position.set(row[0], row[1], row[2]);
      piece.pivot.quaternion.set(row[3], row[4], row[5], row[6]);
      if (!(held > 0)) continue;
      piece.fall ??= createFallPath(row.slice(0, 3), row.slice(7, 10), floor);
      const on = piece.fall.at(held), spin = piece.spin.length();
      piece.pivot.position.set(on.x, on.y, on.z);
      if (spin > 1e-4) piece.pivot.quaternion.premultiply(step.setFromAxisAngle(axis.copy(piece.spin).divideScalar(spin), spin * on.flown));
    }
  }

  function reset() {
    for (const piece of falling) {
      world.remove(piece.pivot);
      if (piece.wing) piece.wing.visible = true; // that wing, even if the jet has been changed since
    }
    falling.length = 0;
    gone.clear();
    const mine = wings();
    if (mine) mine.left.visible = mine.right.visible = true;
  }

  return { snap, snapGear, update, show, reset };
}

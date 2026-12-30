// The parts of the enemy base's defences that move: the Shilka's turret and guns, the Osa's turret,
// missile boxes and turning search aerial, and the Igla shooter. Each turns to face what its crew is
// engaging. It only reads sim/defences.js and sim/defence-guns.js. Sits in the world group. One
// instanced mesh for each part.
import * as THREE from 'three';
import { DEFENCES } from '../config/defences.js';
import { groundTargets } from '../sim/ground-targets.js';
import { lead } from '../sim/defence-guns.js';
import { GROUND_TARGETS as T } from '../config/ground-targets.js';
import { buildMoving, PIVOTS } from './enemy-defence-models.js';

// Drawing only: radians a second the Osa's and the shooter turn, and the search aerial spins.
const TURN = 1.0, AERIAL = 3.5;
const PARTS = { aaa: ['aaaTurret', 'aaaGuns'], sam: ['samTurret', 'samLaunchers', 'samSearch'], manpad: ['shooter'] };
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

// The direction a gun's newest round left in, [n, e, u], or null if it is not firing.
export function firingWay(gun) {
  const r = gun.firing() ? gun.rounds().at(-1) : null;
  if (!r || r.age > 0.15) return null;
  const speed = Math.hypot(r.vn, r.ve, r.vu) || 1;
  return [r.vn / speed, r.ve / speed, r.vu / speed];
}

export function createDefenceMotion(world) {
  // The base's defences, in the order of ENEMY_BASE.defences: the same as sim/defences.js units.
  const things = groundTargets.base().filter((t) => t.kind !== 'shelter');
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const whole = new THREE.Color(0xffffff), charred = new THREE.Color(T.burn.charred);
  const meshes = {};
  for (const [kind, names] of Object.entries(PARTS)) {
    const count = things.filter((t) => t.kind === kind).length;
    for (const name of names) {
      meshes[name] = new THREE.InstancedMesh(buildMoving[name](), material, count);
      meshes[name].userData.hot = true; // white-hot on the targeting pod (world/pod-view.js)
      world.add(meshes[name]);
    }
  }
  const slots = { aaa: 0, sam: 0, manpad: 0 };
  const poses = things.map((t) => ({ t, slot: slots[t.kind]++, yaw: t.heading, pitch: 0, spin: 0, burnt: null }));

  const foot = new THREE.Vector3(), matrix = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const turn = new THREE.Quaternion(), local = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, 'YXZ');

  let past = false; // showing the crash replay's past (show)

  // Places part `name` for this one: [right, up, forward] from the vehicle's foot, offset being along
  // the heading `from`, then turned to `yaw` (radians from north) and tipped up by `pitch`.
  function put(p, name, up, forward, from, yaw, pitch) {
    foot.set(p.t.east + Math.sin(from) * forward, p.t.base + up, -(p.t.north + Math.cos(from) * forward));
    turn.setFromEuler(euler.set(pitch, -yaw, 0));
    meshes[name].setMatrixAt(p.slot, matrix.compose(foot, turn, one));
    meshes[name].instanceMatrix.needsUpdate = true;
  }

  // s: how it is turned, { yaw, pitch, spin }: the live one unless the replay gives another.
  function place(p, s = p) {
    const { kind, heading } = p.t;
    if (kind === 'aaa') {
      put(p, 'aaaTurret', 0, 0, heading, s.yaw, 0);
      put(p, 'aaaGuns', PIVOTS.gun, 0, heading, s.yaw, s.pitch);
    } else if (kind === 'manpad') {
      put(p, 'shooter', PIVOTS.shooter, 0, heading, s.yaw, clamp(s.pitch - 0.26, -0.15, 0.6));
    } else {
      put(p, 'samTurret', 0, PIVOTS.samTurret, heading, s.yaw, 0);
      put(p, 'samLaunchers', PIVOTS.launcher, PIVOTS.samTurret, heading, s.yaw, clamp(s.pitch, 0.12, 0.6));
      // The aerial stands behind the turret's pivot and goes round on its own.
      foot.set(p.t.east + Math.sin(heading) * PIVOTS.samTurret, 0, -(p.t.north + Math.cos(heading) * PIVOTS.samTurret));
      local.set(Math.sin(s.yaw) * PIVOTS.search.f, PIVOTS.search.up, -Math.cos(s.yaw) * PIVOTS.search.f);
      foot.add(local).y += p.t.base;
      turn.setFromEuler(euler.set(0, -s.spin, 0));
      meshes.samSearch.setMatrixAt(p.slot, matrix.compose(foot, turn, one));
      meshes.samSearch.instanceMatrix.needsUpdate = true;
    }
  }

  function colour(p, burnt) {
    for (const name of PARTS[p.t.kind]) {
      meshes[name].setColorAt(p.slot, burnt ? charred : whole);
      meshes[name].instanceColor.needsUpdate = true;
    }
  }

  function paintOne(p, burnt) {
    p.burnt = burnt;
    colour(p, burnt);
  }

  // Turns a towards b the short way, by at most `most`.
  const towards = (a, b, most) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -most, most);

  // Which way it wants to point, [n, e, u], or null to stay as it is.
  function wants(u, me) {
    if (!me) return null;
    const from = [u.north, u.east, u.top];
    if (u.kind === 'aaa') {
      const way = firingWay(u.gun);
      if (way) return way;
    }
    if (!(u.seen > 0)) return null;
    if (u.kind === 'aaa') return lead(from, [me.north, me.east, me.altitude], [me.vn, me.ve, me.vu]);
    return [me.north - u.north, me.east - u.east, me.altitude - u.top];
  }

  // Once a frame. units: sim/defences.js. me: your body (sim/bandit.js), or null when the base is
  // asleep or there is nothing to shoot at.
  function update(dt, units, me) {
    poses.forEach((p, i) => {
      const down = p.t.health <= 0;
      if (down !== p.burnt) paintOne(p, down);
      if (down) return; // knocked out: it stays as it was
      const u = units[i];
      const way = wants(u, me);
      p.spin = (p.spin + AERIAL * dt) % (Math.PI * 2);
      if (way) {
        const yaw = Math.atan2(way[1], way[0]), pitch = Math.atan2(way[2], Math.hypot(way[0], way[1]));
        // While the guns fire the barrels lie exactly along the tracers.
        const exact = u.kind === 'aaa' && !!firingWay(u.gun);
        const most = exact ? Math.PI * 2 : (u.kind === 'aaa' ? DEFENCES.aaa.slew : TURN) * dt;
        p.yaw = towards(p.yaw, yaw, most);
        p.pitch = towards(p.pitch, pitch, most);
      }
      if (way || p.t.kind === 'sam') place(p);
    });
  }

  // For the crash replay, after update() each frame: read(i) gives how unit i was, { yaw, pitch,
  // spin, down }, or null. The live turning goes on unseen; show(null) puts it back.
  function show(read) {
    if (!read && !past) return;
    past = !!read;
    poses.forEach((p, i) => {
      const then = read?.(i);
      colour(p, then ? then.down : p.burnt);
      place(p, then ?? p);
    });
  }

  // The flight restarts: everyone back to rest, whole.
  function reset() {
    for (const p of poses) {
      p.yaw = p.t.heading;
      p.spin = 0;
      p.pitch = p.t.kind === 'manpad' ? 0.26 : 0; // the shooter stands upright
      paintOne(p, false);
      place(p);
    }
    for (const mesh of Object.values(meshes)) mesh.computeBoundingSphere(); // not drawn when you look elsewhere
  }
  reset();

  return { update, reset, show, poses };
}

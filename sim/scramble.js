// The scramble: each enemy jet's way from its shelter into the air, on a set path (the flight model
// takes over once it is up, sim/enemy-jets.js). Shelters stand east of a north-south runway, doors
// facing west: out onto the apron, up the taxiway to the runway's north end, and off southward.
// No graphics code.
import { ENEMY_BASE as BASE } from '../config/enemy-base.js';
import { SCRAMBLE as S } from '../config/scramble.js';
import { SU27 } from '../config/su27-model.js';
import { COCKPIT } from '../config/cockpit.js';
import { heightAt } from './terrain.js';

const RAD = Math.PI / 180;
// The centre of gravity of a Su-27 standing on its wheels, above the ground.
export const STANDING = SU27.cg[1] - (SU27.gear.groundY - COCKPIT.railDrop);

// The way from one shelter as pieces: straight runs between its corners ([north, east]), each corner
// (all right angles) rounded. The last run, south down the runway, goes on as far as it is asked to.
function route(spot) {
  const points = [
    [spot.north, spot.east], [spot.north, S.taxi.apron], [S.taxi.north, S.taxi.apron],
    [S.taxi.north, BASE.runway.east], [S.taxi.north - 100000, BASE.runway.east],
  ];
  const r = S.turnRadius, pieces = [];
  const way = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const heading = (n, e) => (Math.atan2(e, n) / RAD + 360) % 360;
  let from = points[0];
  for (let i = 1; i < points.length; i++) {
    const corner = points[i], next = points[i + 1];
    const u = way(points[i - 1], corner);
    const to = next ? [corner[0] - u[0] * r, corner[1] - u[1] * r] : corner;
    const start = from;
    pieces.push({
      length: Math.hypot(to[0] - start[0], to[1] - start[1]),
      at: (d) => ({ north: start[0] + u[0] * d, east: start[1] + u[1] * d, heading: heading(u[0], u[1]) }),
    });
    if (!next) break;
    const v = way(corner, next);
    pieces.push({
      length: (r * Math.PI) / 2,
      at: (d) => {
        const c = Math.cos(d / r), s = Math.sin(d / r);
        return {
          north: to[0] + v[0] * r * (1 - c) + u[0] * r * s, east: to[1] + v[1] * r * (1 - c) + u[1] * r * s,
          heading: heading(u[0] * c + v[0] * s, u[1] * c + v[1] * s),
        };
      },
    });
    from = [corner[0] + v[0] * r, corner[1] + v[1] * r];
  }
  return pieces;
}
const ROUTES = new Map(BASE.hangars.map((spot) => [spot, route(spot)]));

// Where the path from a shelter is after s metres.
export function path(spot, s) {
  const pieces = ROUTES.get(spot);
  let left = s, i = 0;
  while (i < pieces.length - 1 && left > pieces[i].length) left -= pieces[i++].length;
  return pieces[i].at(left);
}
// How far along it the runway run south begins.
const onRunway = (spot) => ROUTES.get(spot).slice(0, -1).reduce((sum, p) => sum + p.length, 0);

// phase: parked, starting, taxi, lineup, roll, climb, airborne (the path is done), stranded.
function fresh(spot, rank) {
  return {
    phase: 'parked', wait: S.alert + rank * S.spacing, s: 0, speed: 0, pitch: 0, gear: 1, height: 0,
    north: spot.north, east: spot.east, heading: spot.heading,
  };
}

export function createScramble() {
  let jets = [];
  let awake = false;
  const reset = () => { awake = false; jets = BASE.hangars.map((spot, i) => fresh(spot, Math.max(0, S.order.indexOf(i)))); };
  reset();

  function move(j, spot, dt, runway) {
    if (j.phase === 'parked' && awake && runway) j.phase = 'starting';
    const onGround = j.phase === 'starting' || j.phase === 'taxi' || j.phase === 'lineup' || j.phase === 'roll';
    if (onGround && !runway) j.phase = 'stranded';

    if (j.phase === 'starting') {
      if ((j.wait -= dt) <= 0) j.phase = 'taxi';
    } else if (j.phase === 'taxi') {
      j.speed = S.taxiSpeed;
      j.s += j.speed * dt;
      if (j.s >= onRunway(spot) + S.lineUp.length) { j.phase = 'lineup'; j.wait = S.lineUp.seconds; j.speed = 0; }
    } else if (j.phase === 'lineup') {
      if ((j.wait -= dt) <= 0) j.phase = 'roll';
    } else if (j.phase === 'roll') {
      j.speed += S.acceleration * dt;
      j.s += j.speed * dt;
      if (j.speed >= S.liftSpeed) j.phase = 'climb';
    } else if (j.phase === 'stranded') {
      j.speed = Math.max(0, j.speed - S.braking * dt);
      j.s += j.speed * dt;
    } else if (j.phase === 'climb') {
      j.pitch = Math.min(S.climbPitch, j.pitch + S.rotate * dt);
      j.speed = Math.min(S.climbSpeed, j.speed + S.acceleration * dt);
      j.s += j.speed * Math.cos(j.pitch * RAD) * dt;
      j.height += j.speed * Math.sin(j.pitch * RAD) * dt;
      if (j.height > S.gearUp) j.gear = Math.max(0, j.gear - dt / S.gearSeconds);
      if (j.height >= S.handover) j.phase = 'airborne';
    }
    Object.assign(j, path(spot, j.s));
  }

  return {
    reset,
    wake() { awake = true; },
    awake: () => awake,
    // One physics step of jet i. runway: it can still be used. Does nothing once it is airborne.
    step(i, dt, runway = true) {
      if (jets[i].phase !== 'airborne') move(jets[i], BASE.hangars[i], dt, runway);
    },
    jet: (i) => jets[i],
    // The centre of gravity's height over the sea.
    altitude: (i) => heightAt(jets[i].north, jets[i].east) + STANDING + jets[i].height,
    // Still under its shelter's roof (or in the doorway).
    inShelter: (i) => ['parked', 'starting', 'taxi', 'stranded'].includes(jets[i].phase) && jets[i].s < BASE.hangarSize.length / 2 + 5,
    onGround: (i) => !['climb', 'airborne'].includes(jets[i].phase),
  };
}

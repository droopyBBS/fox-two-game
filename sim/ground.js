// Wheels on the ground: springy legs, tyre grip, brakes and nose wheel steering, plus the
// checks for hitting the ground. The ground is flat, at altitude 0. No graphics code.
import { CG, TYRES, HULL_PARTS } from '../config/landing-gear.js';
import { BOXES } from '../config/airfield.js';
import { CARRIER_BOXES } from '../config/carrier.js';
import { inSea } from './terrain.js';
import { enemyBase } from './enemy-base.js';
import { F16 } from '../config/f16.js';

const SQUAT = 0.06;       // how far the legs give when parked
const ROLLING = 0.02, BRAKING = 0.5, SIDE = 0.5; // grip, as a share of the load
// Kinder than a real F-16, on purpose. Above the sink that sets off "pull up" with the gear
// down (config/audio.js), so a landing with no warning is one the gear survives.
const SOLIDS = [...BOXES, ...CARRIER_BOXES]; // hangars, the ship's hull and its island
const HARD = 7;           // m/s of sink that breaks the gear on touchdown (about 1400 ft/min)
const BOTTOMED = 0.35;    // metres a leg can give before it breaks
const SCRAPE = 0.6;       // metres the tail and ventral fins may scrape before it is a crash

// Cockpit coordinates to body axes (forward, right, down) from the centre of gravity.
const body = ([x, y, z]) => [CG[2] - z, x - CG[0], CG[1] - y];

// Each contact point is SQUAT below the drawn tyre, so a parked jet's tyres sit on the ground.
export const LEGS = [
  { wheel: 'nose', spring: 200e3, damper: 23e3, steers: true },
  { wheel: 'left', spring: 650e3, damper: 70e3 },
  { wheel: 'right', spring: 650e3, damper: 70e3 },
];
// The rearmost low points (x < -3 in body axes) touch first when the nose is held high on landing.
// The same points grouped by hitbox part, each with its scrape allowance as a fourth number.
const PART_POINTS = {};
// Where the wheels and the hull points are, from the picked jet's numbers (config/landing-gear.js).
// Another jet (sim/airframe.js) changes those and calls this again.
export function refreshGround() {
  for (const leg of LEGS) {
    const [x, y, z] = body(TYRES[leg.wheel]);
    Object.assign(leg, { at: TYRES[leg.wheel], x, y, z: z + SQUAT });
  }
  for (const [name, points] of Object.entries(HULL_PARTS)) {
    PART_POINTS[name] = points.map(body).map(([x, y, z]) => [x, y, z, x < -3 && z > 0 ? SCRAPE : 0]);
  }
}
refreshGround();
const clamp = (v) => Math.min(1, Math.max(-1, v));

// m is the body-to-ground rotation as [r11..r33]. motion: { altitude, u, v, w, p, q, r }.
// controls: { brake 0..1, steer (radians, right positive) }.
export function groundForces(m, motion, controls) {
  const [r11, r12, r13, r21, r22, r23, r31, r32, r33] = m;
  const { altitude, u, v, w, p, q, r } = motion;
  const out = { fx: 0, fy: 0, fz: 0, l: 0, m: 0, n: 0, onGround: false, sink: 0, deepest: 0 };
  const flat = Math.hypot(r11, r21);
  for (const leg of LEGS) {
    const { x, y, z } = leg;
    const depth = r31 * x + r32 * y + r33 * z - altitude;
    if (depth <= 0 || flat < 0.1) continue;
    // Velocity of this wheel, in body axes and then north, east, down.
    const vx = u + q * z - r * y, vy = v + r * x - p * z, vz = w + p * y - q * x;
    const north = r11 * vx + r12 * vy + r13 * vz;
    const east = r21 * vx + r22 * vy + r23 * vz;
    const sink = r31 * vx + r32 * vy + r33 * vz;
    const load = Math.max(0, F16.legStiffness * (leg.spring * depth + leg.damper * sink));

    // Which way the wheel rolls, along the ground.
    const turn = leg.steers ? controls.steer : 0;
    const hn = r11 / flat, he = r21 / flat;
    const fn = hn * Math.cos(turn) - he * Math.sin(turn);
    const fe = hn * Math.sin(turn) + he * Math.cos(turn);
    const along = north * fn + east * fe;
    const across = east * fn - north * fe;
    const grip = leg.steers ? ROLLING : ROLLING + controls.brake * BRAKING;
    const drag = -load * grip * clamp(along / 0.05); // smoothed, so a parked jet holds still
    const side = -load * SIDE * clamp(across / 0.5);

    const Fn = drag * fn - side * fe;
    const Fe = drag * fe + side * fn;
    const Fd = -load;
    const fx = r11 * Fn + r21 * Fe + r31 * Fd;
    const fy = r12 * Fn + r22 * Fe + r32 * Fd;
    const fz = r13 * Fn + r23 * Fe + r33 * Fd;
    out.fx += fx;
    out.fy += fy;
    out.fz += fz;
    out.l += y * fz - z * fy;
    out.m += z * fx - x * fz;
    out.n += x * fy - y * fx;
    out.onGround = true;
    out.sink = Math.max(out.sink, sink);
    out.deepest = Math.max(out.deepest, depth);
  }
  return out;
}

// Has anything that is not a wheel reached the ground? groundAt(north, east) gives the height
// of the ground that far from the centre of gravity.
export function hullStrike(m, altitude, groundAt = () => 0) {
  return hullStrikeParts(m, altitude, groundAt).length > 0;
}

// Which hitbox parts ('body', 'leftWing', 'rightWing') have reached the ground: a list, empty if none.
export function hullStrikeParts(m, altitude, groundAt = () => 0) {
  return Object.keys(HULL_PARTS).filter((part) => PART_POINTS[part].some(([x, y, z, give]) =>
    altitude + give - (m[6] * x + m[7] * y + m[8] * z)
    <= groundAt(m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z)));
}

// Which hitbox parts ('body', 'leftWing', 'rightWing') have reached the water: a list, empty if none.
// A wheel counts as the body. Wheels do not roll on the sea.
export function seaStrikeParts(m, north, east, altitude) {
  const wet = ([x, y, z]) => altitude - (m[6] * x + m[7] * y + m[8] * z) <= 0
    && inSea(north + m[0] * x + m[1] * y + m[2] * z, east + m[3] * x + m[4] * y + m[5] * z);
  const legs = LEGS.map(({ x, y, z }) => [x, y, z]);
  return Object.keys(HULL_PARTS).filter((part) => (part === 'body' ? [...PART_POINTS.body, ...legs] : PART_POINTS[part]).some(wet));
}
export const seaStrike = (m, north, east, altitude) => seaStrikeParts(m, north, east, altitude).length > 0;

// Which hitbox parts have gone into a hangar (or the ship, or the enemy base's shelters and buildings)?
// north, east, altitude: the centre of gravity.
export function hangarStrikeParts(m, north, east, altitude) {
  const solids = enemyBase.near(north, east) ? enemyBase.solids() : SOLIDS;
  const inside = ([x, y, z]) => {
    const n = north + m[0] * x + m[1] * y + m[2] * z, e = east + m[3] * x + m[4] * y + m[5] * z;
    const up = altitude - (m[6] * x + m[7] * y + m[8] * z);
    return solids.some((b) => n >= b[0] && n <= b[1] && e >= b[2] && e <= b[3] && up >= b[4] && up <= b[5]);
  };
  return Object.keys(HULL_PARTS).filter((part) => PART_POINTS[part].some(inside));
}
export const hangarStrike = (m, north, east, altitude) => hangarStrikeParts(m, north, east, altitude).length > 0;

export const broken = (touch, landing) => touch.deepest > BOTTOMED || (landing && touch.sink > HARD);

// Where a parked jet settles: nose-up angle (radians) and height of the centre of gravity.
export function restingPose(weight) {
  const [nose, main] = LEGS;
  let angle = 0, altitude = 0;
  for (let i = 0; i < 20; i++) {
    const ahead = (leg) => leg.x * Math.cos(angle) + leg.z * Math.sin(angle);
    const onNose = (weight * -ahead(main)) / (ahead(nose) - ahead(main));
    const noseDepth = onNose / (F16.legStiffness * nose.spring);
    const mainDepth = (weight - onNose) / (2 * F16.legStiffness * main.spring);
    const height = (leg) => leg.z * Math.cos(angle) - leg.x * Math.sin(angle);
    angle += (height(nose) - height(main) - (noseDepth - mainDepth)) / (nose.x - main.x);
    altitude = height(main) - mainDepth;
  }
  return { angle, altitude };
}

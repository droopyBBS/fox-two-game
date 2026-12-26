// Do two jets touch? Each is a set of little balls laid along its shape. No graphics code.
import { HITBOX } from '../config/hitbox.js';

// Turn [forward, right, down] by the attitude q = [w, x, y, z] (body to north-east-down).
export function turn(q, [x, y, z]) {
  const [w, qx, qy, qz] = q;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + w * tx + qy * tz - qz * ty, y + w * ty + qz * tx - qx * tz, z + w * tz + qx * ty - qy * tx];
}

// The balls in the world: [north, east, down, radius] from a centre (north, east, up) and attitude.
export function balls(q, north, east, up, shape = HITBOX.balls) {
  return shape.map((b) => {
    const [n, e, d] = turn(q, b);
    return [north + n, east + e, -up + d, b[3]];
  });
}

// An attitude from a heading (radians clockwise from north) and a right bank.
export function levelAttitude(heading, bank) {
  const a = heading / 2, b = bank / 2;
  return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b)];
}

// a and b are { q, north, east, up }; each can add its own shape (else the F-16's balls).
export function touching(a, b) {
  if (Math.hypot(a.north - b.north, a.east - b.east, a.up - b.up) > HITBOX.reach) return false;
  const first = balls(a.q, a.north, a.east, a.up, a.shape);
  const second = balls(b.q, b.north, b.east, b.up, b.shape);
  return first.some((p) => second.some((r) => Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) < p[3] + r[3]));
}

// While the boom is on, you are locked to the tanker (the user's wish: a real boom cannot hold a
// jet): the stick, rudder and speed brake do nothing, the throttle very little, and the jet is eased
// to the contact place at the tanker's speed, heading and bank. The disconnect button still lets go.
// Numbers: REFUEL.hold. No graphics code.
import * as sim from './flight.js';
import { turn } from './hitbox.js';
import { tip } from './boom.js';
import { attitudeOf } from './refuel-contact.js';
import { REFUEL } from '../config/refuel.js';

const H = REFUEL.hold;

// The attitude [w, x, y, z] for a heading, pitch and bank in radians.
function attitude(heading, pitch, bank) {
  const [cz, sz, cy, sy, cx, sx] = [heading, pitch, bank].flatMap((v) => [Math.cos(v / 2), Math.sin(v / 2)]);
  return [cz * cy * cx + sz * sy * sx, cz * cy * sx - sz * sy * cx, cz * sy * cx + sz * cy * sx, sz * cy * cx - cz * sy * sx];
}

export function createBoomHold() {
  let lever = 0; // the throttle as last passed on while free: held near here
  let pitch = null; // the pitch that flies level, taken at contact

  return {
    release() { pitch = null; },
    // Your controls as the flight model gets them.
    limit(input, connected) {
      if (!connected) { lever = input.throttle; return input; }
      return { ...input, pitch: 0, roll: 0, yaw: 0, speedBrake: false, throttle: lever + H.throttle * (input.throttle - lever) };
    },
    // One physics step while connected. socket, was: your receptacle now and a step ago, in the
    // tanker's frame. tanker: its state.
    step(aircraft, socket, was, tanker, dt) {
      const s = aircraft.state;
      pitch ??= Math.atan2(s[sim.W], s[sim.U]);
      // Ease the nose and wings to the tanker's, and still the rates.
      const now = attitudeOf(s), goal = attitude(tanker.heading, pitch, tanker.bank);
      const way = now.reduce((sum, v, i) => sum + v * goal[i], 0) < 0 ? -1 : 1;
      const share = Math.min(1, H.level * dt);
      const next = now.map((v, i) => v + (way * goal[i] - v) * share);
      const size = Math.hypot(...next);
      // The speed stays as it was through the air while the nose moves, not turned with the jet.
      const world = turn(now, [s[sim.U], s[sim.V], s[sim.W]]);
      next.forEach((v, i) => { s[sim.Q0 + i] = v / size; });
      for (const i of [sim.P, sim.Q, sim.R]) s[i] *= 1 - share;

      // Draw the socket to the contact place and match the tanker's speed.
      const [, up, aft] = tip({ ...REFUEL.boom.ideal, azimuth: 0 });
      const [r, u, a] = [0, up, aft].map((to, i) => (H.pull * (to - socket[i]) - H.damp * ((socket[i] - was[i]) / dt)) * dt);
      // The change of speed, out of the tanker's (banked) frame: the reverse of tanker.local.
      const right = r * Math.cos(tanker.bank) + u * Math.sin(tanker.bank);
      const rise = u * Math.cos(tanker.bank) - r * Math.sin(tanker.bank);
      world[0] += -a * Math.cos(tanker.heading) - right * Math.sin(tanker.heading);
      world[1] += right * Math.cos(tanker.heading) - a * Math.sin(tanker.heading);
      world[2] -= rise;
      const [w, x, y, z] = attitudeOf(s);
      [s[sim.U], s[sim.V], s[sim.W]] = turn([w, -x, -y, -z], world); // back into the jet's axes
    },
  };
}

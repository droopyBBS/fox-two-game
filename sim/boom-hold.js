// While the boom is on, a helper (the user's wish: a real boom cannot hold a jet): light stick
// does nothing, a hard push does less, the rudder is off, and the jet is eased to the contact place
// at the tanker's speed, so it takes a deliberate shove to come off. Numbers: REFUEL.hold.
// No graphics code.
import * as sim from './flight.js';
import { turn } from './hitbox.js';
import { tip } from './boom.js';
import { attitudeOf } from './refuel-contact.js';
import { REFUEL } from '../config/refuel.js';

const H = REFUEL.hold;

const soft = (v) => Math.sign(v) * H.stick * Math.max(0, (Math.abs(v) - H.dead) / (1 - H.dead));
export const softened = (input) => ({ ...input, pitch: soft(input.pitch), roll: soft(input.roll), yaw: 0 });

// socket, was: your receptacle now and a step ago, in the tanker's frame. tanker: its state.
export function holdOnBoom(aircraft, socket, was, tanker, dt) {
  const [, up, aft] = tip({ ...REFUEL.boom.ideal, azimuth: 0 });
  const [r, u, a] = [0, up, aft].map((goal, i) => (H.pull * (goal - socket[i]) - H.damp * ((socket[i] - was[i]) / dt)) * dt);
  // The change of speed, out of the tanker's (banked) frame: the reverse of tanker.local.
  const right = r * Math.cos(tanker.bank) + u * Math.sin(tanker.bank);
  const rise = u * Math.cos(tanker.bank) - r * Math.sin(tanker.bank);
  const north = -a * Math.cos(tanker.heading) - right * Math.sin(tanker.heading);
  const east = right * Math.cos(tanker.heading) - a * Math.sin(tanker.heading);
  const s = aircraft.state;
  const [w, x, y, z] = attitudeOf(s);
  const [forward, side, down] = turn([w, -x, -y, -z], [north, east, -rise]); // into the jet's axes
  s[sim.U] += forward;
  s[sim.V] += side;
  s[sim.W] += down;
}

// The boom and its operator: follows your socket, plugs in, stays while you are inside the
// envelope and lets go when you leave it. No graphics code.
import { REFUEL } from '../config/refuel.js';

const B = REFUEL.boom;
const DEG = 180 / Math.PI;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const towards = (now, target, step) => now + clamp(target - now, -step, step);
const inside = (v, [lo, hi]) => v >= lo && v <= hi;

// The angles and extension that would put the tip on a point [right, up, aft].
export function reach([x, y, z]) {
  const length = Math.hypot(x, y, z);
  return { elevation: Math.asin(clamp(-y / (length || 1), -1, 1)) * DEG, azimuth: Math.atan2(x, z) * DEG, extend: length - B.length };
}

export function tip({ elevation, azimuth, extend }) {
  const e = elevation / DEG, a = azimuth / DEG, length = B.length + extend;
  return [length * Math.cos(e) * Math.sin(a), -length * Math.sin(e), length * Math.cos(e) * Math.cos(a)];
}

const within = (at, zone) => inside(at.elevation, zone.elevation) && Math.abs(at.azimuth) <= zone.azimuth && inside(at.extend, zone.extend);

export function createBoom() {
  const pose = { ...B.ready }, previous = { ...B.ready };
  let contact = false, plugging = false, away = false;
  let since = Infinity; // seconds since it last let go
  let wait = 0;         // seconds before it will plug again
  let latched = false;  // waiting for the door to be shut and reopened (a jet with cycleDoor)
  let touched = false;  // the boom was being bumped on the step before
  let director = null;

  function release(replug) {
    contact = plugging = false;
    since = 0;
    wait = replug;
  }

  // One step of the operator's hands towards `goal`, never into your jet: a move that would bring
  // the boom too close is not made, and if it is already too close he lifts it and draws it in.
  function move(goal, dt, gap) {
    const stepTo = (to) => ({
      elevation: towards(pose.elevation, to.elevation, B.turn * dt),
      azimuth: towards(pose.azimuth, to.azimuth, B.turn * dt),
      extend: towards(pose.extend, to.extend, B.slide * dt),
    });
    let next = stepTo(goal);
    if (gap) {
      const now = gap(tip(pose)), then = gap(tip(next));
      if (then < B.margin && then < now) {
        const lifted = stepTo({ ...B.clear, azimuth: pose.azimuth });
        next = now < B.margin && gap(tip(lifted)) > now ? lifted : pose;
      }
    }
    Object.assign(pose, next);
  }

  return {
    reset() {
      Object.assign(pose, B.ready);
      Object.assign(previous, B.ready);
      contact = plugging = away = touched = latched = false;
      since = Infinity;
      wait = 0;
      director = null;
    },
    // socket: your receptacle in the tanker's frame. speed: how fast it moves against the tanker.
    // open: your door. full: nothing more to give. press: your disconnect button, just pressed.
    // bumped: your jet is touching the boom. gap(tip): metres between your jet and a boom ending
    // there (below 0 they touch; sim/refuel-contact.js), so it never swings into you. hold: do not plug in (waved off, or you said thanks).
    // cycle: after letting go, the door must be shut before the next contact. Returns { note, connected, crash }.
    step(dt, { socket, speed, open, full, press, bumped, gap, hold, cycle }) {
      Object.assign(previous, pose);
      const out = { note: null, connected: false, crash: false };
      const at = reach(socket);
      since += dt;
      wait = Math.max(0, wait - dt);
      if (!wait) away = false;
      if (!open) latched = false;

      if (contact) {
        const why = press ? 'DISCONNECT' : full ? 'TANK FULL' : !open ? 'DOOR SHUT: DISCONNECT'
          : at.extend < B.envelope.extend[0] ? 'BREAKAWAY' : !within(at, B.envelope) ? 'OUT OF LIMITS: DISCONNECT' : null;
        if (why) {
          latched = !!cycle && open;
          away = why === 'BREAKAWAY';
          out.note = !latched || away || full ? why : press ? 'DISCONNECT: RECYCLE RCVR' : `${why}, RECYCLE RCVR`;
          release(press || away ? B.replug : B.discLight);
        }
      } else if (bumped && !touched && !plugging) {
        if (speed >= REFUEL.hardHit) out.crash = true;
        out.note = 'BREAKAWAY';
        away = true;
        release(B.replug);
      }
      // Still touching it on letting go is not a fresh bump (the boom lies close over the canopy).
      touched = bumped;

      // Where the operator wants it.
      const close = at.extend + B.length < B.track.distance && Math.abs(at.azimuth) < B.track.azimuth && at.elevation > 0;
      const near = open && !full && !away && !hold && close;
      // He only brings it down onto you once your socket is nearly where he can plug in. Until
      // then, with you close (door open or shut), it is held in and high, out of your way.
      let goal = away ? B.away : close ? B.clear : B.ready;
      if (near && within(at, B.reach)) {
        goal = {
          elevation: clamp(at.elevation, ...B.track.limits.elevation),
          azimuth: clamp(at.azimuth, -B.track.limits.azimuth, B.track.limits.azimuth),
          extend: clamp(at.extend - (wait || latched ? B.standoff * 2 : B.standoff), 0, B.most),
        };
      }
      plugging = !contact && near && !wait && !latched && within(at, B.contact) && speed < B.contact.speed;
      if (plugging) goal = at;
      if (contact) Object.assign(pose, at);
      else {
        // Plugging in he is putting it on your socket, close over the canopy: nothing holds him off.
        move(goal, dt, plugging ? null : gap);
        if (plugging && Math.abs(pose.extend - at.extend) < 0.1 && Math.abs(pose.elevation - at.elevation) < 1 && Math.abs(pose.azimuth - at.azimuth) < 1) {
          contact = true;
          plugging = false;
          Object.assign(pose, at);
          out.connected = true;
          out.note = 'CONTACT';
        }
      }

      const R = REFUEL.director, I = B.ideal;
      director = contact || plugging || (near && Math.abs(at.extend - I.extend) < R.near)
        ? { vertical: clamp((at.elevation - I.elevation) / R.elevation, -1, 1), foreAft: clamp((at.extend - I.extend) / R.extend, -1, 1) }
        : null;
      return out;
    },
    connected: () => contact,
    // What the lights by the HUD say (the door shut: all dark).
    lights: (open) => {
      const disc = open && !contact && (latched || since < B.discLight);
      return { ready: open && !contact && !disc, engaged: open && contact, disc };
    },
    director: () => director, // { vertical, foreAft } correction needed, or null: lights dark
    tip: () => tip(pose),
    // Between the step before and this one, for drawing.
    pose: (t) => ({
      elevation: previous.elevation + (pose.elevation - previous.elevation) * t,
      azimuth: previous.azimuth + (pose.azimuth - previous.azimuth) * t,
      extend: previous.extend + (pose.extend - previous.extend) * t,
    }),
  };
}

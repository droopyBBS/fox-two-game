// Ground mode and the targeting pod: where the pod looks, what it has locked and whether it can see
// it. Points are { north, east, up } in metres. No graphics code. The GBU-12 reads the designation
// from here (point, lockedId, status) and may set it (setGround, designate).
import { TGP } from '../config/tgp.js';
import { CG } from '../config/landing-gear.js';
import { heightAt, PEAK } from './terrain.js';
import { turn } from './hitbox.js';
import { groundTargets } from './ground-targets.js';

const RAD = Math.PI / 180;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; // [north, east, up]
const angleBetween = (a, b) => Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1), -1, 1));
// A point of the jet (x right, y up, z back from the pilot's eye) as forward, right, down from the centre of gravity.
const fromCg = ([x, y, z]) => [CG[2] - z, x - CG[0], CG[1] - y];

// Where a ray from `from` (towards dir, both [north, east, up]) first meets the ground, or null.
export function groundHit(from, dir, far = 60000) {
  const length = Math.hypot(...dir);
  const at = (t) => from.map((v, k) => v + (dir[k] / length) * t);
  const under = (p) => p[2] <= heightAt(p[0], p[1]);
  // Start where the ray comes down to the highest peaks: the air above needs no looking at.
  const falling = -dir[2] / length;
  const first = from[2] > PEAK ? (falling > 0 ? (from[2] - PEAK) / falling : far) : 0;
  for (let last = first, t = first; t < far;) {
    const p = at(t), gap = p[2] - heightAt(p[0], p[1]);
    if (gap <= 0) {
      for (let k = 0; k < 14; k++) {
        const middle = (last + t) / 2;
        if (under(at(middle))) t = middle;
        else last = middle;
      }
      const hit = at(t);
      return [hit[0], hit[1], heightAt(hit[0], hit[1])];
    }
    last = t;
    t += clamp(gap * 0.5, 10, 150); // the ground is flat triangles 300 m across
  }
  return null;
}

// Is there a hill between the two points? The last few metres do not count: the point is on the ground.
export function hidden(from, to) {
  const d = sub(to, from), length = Math.hypot(...d);
  for (let t = 40; t < length - 40; t += 60) {
    const share = t / length, up = from[2] + d[2] * share;
    if (up < PEAK && heightAt(from[0] + d[0] * share, from[1] + d[1] * share) > up) return true;
  }
  return false;
}

// The highest the pod can see, degrees above the jet's level, in a direction (degrees from the nose).
export function maskLimit(azimuth) {
  const table = TGP.mask;
  const k = Math.max(1, table.findIndex(([a]) => a >= azimuth));
  const [a0, e0] = table[k - 1], [a1, e1] = table[k];
  return e0 + (e1 - e0) * ((azimuth - a0) / (a1 - a0));
}

function create() {
  let own = null;      // the jet, at the last step
  let on = false;
  let point = null;    // [north, east, up]: what the pod looks at
  let id = null;       // the vehicle it has locked
  let view = 0;
  let aim = null;      // { north, east } a mission points it at, over the two usual places
  let pushing = false; // the thumbstick is moving the sight
  let waitX = 0, waitY = 0, wait = 0; // thumbstick movement not yet applied, and how long it has built up
  let terrain = false; // a hill is in the way
  let sinceLooked = 0;
  let seconds = 0;     // the traffic clock, for which vehicles are alive
  let steps = 0;       // counts steps, so the picture is only drawn again when the jet has moved on

  const toWorld = (body) => { const [n, e, d] = turn(own.q, body); return [n, e, -d]; };
  const toBody = ([n, e, u]) => turn([own.q[0], -own.q[1], -own.q[2], -own.q[3]], [n, e, -u]);
  const jetPoint = (at) => toWorld(fromCg(at)).map((v, k) => v + [own.north, own.east, own.up][k]);
  const podAt = () => jetPoint(TGP.eye);

  // The line of sight in the jet's own axes, as degrees from the nose and above the jet's level.
  function bodyAngles(to) {
    const [f, r, d] = toBody(sub(to, podAt()));
    return { azimuth: Math.atan2(r, f) / RAD, elevation: Math.atan2(-d, Math.hypot(f, r)) / RAD };
  }
  const maskedByBody = (to) => { const a = bodyAngles(to); return a.elevation > maskLimit(a.azimuth); };

  // own is null just after a restart, before the first step: a designation made then is looked at later.
  function look() { terrain = !!own && !!point && hidden(podAt(), point); sinceLooked = 0; }

  function hold(to, lockedId = null) {
    waitX = waitY = wait = 0;
    point = to;
    id = lockedId;
    look();
  }

  // The column or the enemy base: the nearer one, but not one left far behind while the other is ahead.
  function steerpoint() {
    if (aim) return aim;
    const [fn, fe] = toWorld([1, 0, 0]);
    const away = (p) => Math.hypot(p.north - own.north, p.east - own.east);
    const usable = (p) => (p.north - own.north) * fn + (p.east - own.east) * fe > 0 || away(p) < TGP.behindReach;
    const both = [TGP.steerpoint, TGP.farSteerpoint].sort((a, b) => away(a) - away(b));
    return both.find(usable) ?? both[0];
  }

  // Point the pod at the steerpoint, or, if the jet is in the way, at the ground ahead.
  function cage() {
    const { north, east } = steerpoint();
    const steer = [north, east, heightAt(north, east)];
    if (!maskedByBody(steer)) return hold(steer);
    const [n, e] = toWorld([1, 0, 0]);
    const flat = Math.hypot(n, e) || 1, drop = Math.tan(TGP.ahead.depression * RAD);
    const pod = podAt();
    const hit = groundHit(pod, [n / flat, e / flat, -drop], TGP.ahead.most);
    const far = [pod[0] + (n / flat) * TGP.ahead.most, pod[1] + (e / flat) * TGP.ahead.most];
    hold(hit ?? [...far, heightAt(...far)]);
  }

  // The vehicle under, or very near, the crosshair: lock it.
  function tryLock() {
    const pod = podAt(), line = sub(point, pod);
    const reach = (TGP.views[view].fov / 2) * TGP.snapShare * RAD;
    let best = null, least = Infinity;
    for (const t of groundTargets.list(seconds)) {
      if (!t.alive) continue;
      const to = sub([t.north, t.east, t.up], pod);
      const angle = angleBetween(line, to);
      const size = Math.atan2(t.size.length / 2, Math.hypot(...to));
      if (angle < Math.max(reach, size) && angle < least) [best, least] = [t, angle];
    }
    if (!best || maskedByBody([best.north, best.east, best.up]) || hidden(pod, [best.north, best.east, best.up])) return false;
    hold([best.north, best.east, best.up], best.id);
    view = Math.max(view, TGP.lockView);
    return true;
  }

  // Moves the sight by what has built up. Finding the ground again is the costly part, so it is done
  // TGP.slewRate times a second, not at every physics step.
  function move() {
    if (!waitX && !waitY) return;
    const pod = podAt(), [n, e, u] = sub(point, pod), flat = Math.hypot(n, e);
    const azimuth = Math.atan2(e, n) + waitX;
    const elevation = clamp(Math.atan2(u, flat) + waitY, -89.5 * RAD, -0.1 * RAD);
    const hit = groundHit(pod, [Math.cos(azimuth) * Math.cos(elevation), Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation)]);
    if (hit) point = hit;
    waitX = waitY = wait = 0;
  }

  // x right, y up: the thumbstick, -1..1. The picture is level with the horizon, so this is too.
  function slew(dt, x, y) {
    const push = Math.hypot(x, y);
    if (push <= TGP.deadZone) {
      if (pushing) { move(); pushing = false; tryLock(); }
      return;
    }
    pushing = true;
    id = null;
    const turned = (TGP.views[view].slew * RAD * dt * Math.min(1, (push - TGP.deadZone) / (1 - TGP.deadZone))) / push;
    waitX += x * turned;
    waitY += y * turned;
    if ((wait += dt) >= 1 / TGP.slewRate) move();
  }

  function setGround(yes) {
    const next = !!yes;
    if (next === on) return;
    on = next;
    pushing = false;
    if (on) {
      view = 0;
      if (own) cage();
    } else {
      point = id = null;
    }
  }

  // now: { q, north, east, up, vn, ve } of the jet's centre of gravity. input: { x, y } the thumbstick.
  // time: the traffic clock.
  function step(dt, now, input, time) {
    own = now;
    seconds = time;
    steps++;
    if (!on) return;
    if (!point) cage();
    slew(dt, input?.x ?? 0, input?.y ?? 0);
    if (id !== null) {
      const t = groundTargets.list(seconds)[id];
      if (t.alive) point = [t.north, t.east, t.up];
      else id = null; // destroyed: stay on the spot
    }
    if ((sinceLooked += dt) >= 0.1) look();
  }

  const asPoint = () => (point ? { north: point[0], east: point[1], up: point[2] } : null);

  function status() {
    const out = { on, id, view, ...TGP.views[view], slewing: pushing, point: asPoint(), steps, visible: false, masked: null, warning: false };
    if (!on || !own || !point) return out;
    const pod = podAt(), line = sub(point, pod), angles = bodyAngles(point);
    const limit = maskLimit(angles.azimuth);
    out.masked = angles.elevation > limit ? 'body' : terrain ? 'terrain' : null;
    out.visible = out.masked === null;
    out.warning = angles.elevation > limit - TGP.maskWarning;
    out.azimuth = angles.azimuth;
    out.elevation = angles.elevation;
    out.bearing = Math.atan2(line[1], line[0]) / RAD;
    out.down = Math.atan2(-line[2], Math.hypot(line[0], line[1])) / RAD;
    out.range = Math.hypot(...line);
    out.sight = toBody(sub(point, jetPoint([0, 0, 0]))); // from the pilot's eye: forward, right, down
    out.height = own.up - heightAt(own.north, own.east);
    const speed = Math.hypot(own.vn, own.ve);
    out.timeToGo = speed > 30 ? Math.hypot(point[0] - own.north, point[1] - own.east) / speed : null;
    return out;
  }

  return {
    step,
    status,
    on: () => on,
    point: asPoint,
    lockedId: () => id,
    setGround,
    toggle: () => setGround(!on),
    steerTo(at) { aim = at; }, // null: the usual places again
    // Put the sight on { north, east, up }, or lock vehicle { id }. For the "Bombing run" start.
    designate(to) {
      if (to?.id !== undefined) {
        const t = groundTargets.list(seconds)[to.id];
        if (t) hold([t.north, t.east, t.up], t.alive ? t.id : null);
      } else if (to) hold([to.north, to.east, to.up ?? heightAt(to.north, to.east)]);
    },
    // Swing the pod to where the pilot looks: a direction from the pilot's eye in the jet's axes
    // [forward, right, down]. False if that line never meets the ground.
    lookAlong(body) {
      if (!on || !own) return false;
      const hit = groundHit(jetPoint([0, 0, 0]), toWorld(body));
      if (!hit) return false;
      view = 0;
      pushing = false;
      hold(hit);
      tryLock();
      return true;
    },
    cycleView() { if (on) view = (view + 1) % TGP.views.length; },
    reset() { on = false; point = id = null; view = 0; pushing = terrain = false; own = null; waitX = waitY = wait = 0; },
  };
}

export const tgp = create();

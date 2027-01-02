// The HARM's list: the enemy radars whose places are known, which of them its seeker hears (HAS), the
// cursor on that list and the one marked. One not heard stays listed as a known position (POS) until it
// is destroyed. Nothing is launched here. ui/page-harm.js draws the list. No graphics code.
import { HARM } from '../config/harm.js';
import { DEFENCES } from '../config/defences.js';
import { createRadarCursor } from '../ui/radar-cursor.js';
import { inSight } from './line-of-sight.js';
import { turn } from './hitbox.js';

const S = HARM.seeker, K = HARM.known;
const DEG = 180 / Math.PI;

// Is this defence's radar on the air? The one place to ask, so a crew that switches off (radarOff)
// goes quiet to the seeker.
export const emitting = (unit) => !!HARM.radars[unit.kind] && !unit.down && !unit.radarOff;

const STATES = { search: 'SRCH', track: 'TRK', launch: 'LNCH' };

export function createHarm() {
  let source = () => null; // the defences' units, or null on a flight without them
  const cursor = createRadarCursor(); // the air radar's own movement and snapping, up and down the list
  // unit id -> { unit, can, on, quiet: seconds unheard, heard: within the memory, sight: [forward, right, down] }
  const sites = new Map();
  let marked = null;       // the id of the marked radar
  let selected = false, live = false, sinceLook = Infinity;

  function reset() {
    sites.clear();
    cursor.reset();
    marked = null;
    selected = live = false;
    sinceLook = Infinity;
  }

  // Could the seeker hear it from here? sight: towards it in the jet's axes; from: the jet.
  function reaches(unit, [forward, right, down], from) {
    return emitting(unit) && Math.hypot(forward, right, down) <= S.range
      && Math.abs(Math.atan2(right, forward)) * DEG <= S.azimuth
      && Math.abs(Math.atan2(down, Math.hypot(forward, right))) * DEG <= S.elevation
      && inSight([unit.north, unit.east, unit.top], [from.north, from.east, from.up]);
  }

  function listen(dt, own, units) {
    const [w, x, y, z] = own.q, back = [w, -x, -y, -z];
    const look = (sinceLook += dt) >= S.look;
    if (look) sinceLook = 0;
    for (const unit of units) {
      if (!HARM.radars[unit.kind]) continue;
      if (unit.down) { sites.delete(unit.id); continue; } // destroyed: off the list
      const sight = turn(back, [unit.north - own.north, unit.east - own.east, own.up - unit.top]);
      let h = sites.get(unit.id);
      if (!h) sites.set(unit.id, h = { can: false, quiet: Infinity });
      const can = look ? reaches(unit, sight, own) : h.can;
      Object.assign(h, { unit, sight, can, on: can && emitting(unit) });
      h.quiet = h.on ? 0 : h.quiet + dt;
      h.heard = h.quiet <= S.memory;
    }
  }

  // Near enough and far enough round to the front for a shot at its known place?
  const within = ([forward, right, down]) => Math.hypot(forward, right, down) <= K.range
    && Math.atan2(Math.hypot(right, down), forward) * DEG <= K.cone;

  // The list, top to bottom, in the order the defences are in, so rows do not swap about.
  function rows() {
    return [...sites.values()].sort((a, b) => a.unit.id - b.unit.id).map((h, i) => ({
      id: h.unit.id,
      code: DEFENCES[h.unit.kind].label,
      name: HARM.radars[h.unit.kind].name,
      bearing: Math.atan2(h.sight[1], h.sight[0]) * DEG, // degrees right of the nose
      // '' just after it has gone quiet, then POS
      state: h.on ? STATES[h.unit.state] ?? 'SRCH' : h.heard ? '' : 'POS',
      fire: h.on || within(h.sight),
      marked: h.unit.id === marked,
      share: 1 - (i + 0.5) * HARM.rowShare, // its place for the cursor, 1 at the top
    }));
  }

  // One physics step. own: { q, north, east, up }. stick: { x, y } of the right thumbstick while it
  // holds the stick, y up (or keys U and K). picked: the HARM is the selected weapon. carried: any left.
  function step(dt, own, { stick, picked, carried }) {
    selected = picked;
    const units = picked || carried ? source() : null;
    live = !!units;
    if (units) listen(dt, own, units);
    else sites.clear();
    if (!sites.has(marked)) marked = null;
    if (!selected) { cursor.drop(); return; } // the thumbstick is someone else's
    const list = rows().map((r) => ({ id: r.id, azimuth: 0, range: r.share }));
    const snapped = cursor.update(dt, list, { thumbX: 0, thumbY: -stick.y }, true, 1);
    if (snapped !== null) marked = snapped; // letting go on a row marks it, as on the radar
  }

  return {
    // units: a function giving the defences' units, or null while there are none on this flight.
    connect(units) { source = units; },
    reset,
    step,
    rows,
    selected: () => selected,
    live: () => live,
    cursor: () => ({ y: cursor.at().y, on: cursor.target() !== null }),
    // The marked radar, or null. on: heard transmitting now (false while it is quiet or hidden).
    // known: not heard, so it is only a known place. fire: a HARM may be sent at it.
    designated() {
      const h = sites.get(marked);
      return h ? { id: marked, north: h.unit.north, east: h.unit.east, altitude: h.unit.top, on: h.on, known: !h.heard, fire: h.on || within(h.sight) } : null;
    },
    // For the HUD: which way the marked radar lies in the jet's axes, and its code. Or null.
    cue() {
      const h = sites.get(marked);
      return h ? { sight: h.sight, code: DEFENCES[h.unit.kind].label, on: h.on, known: !h.heard } : null;
    },
  };
}

export const harm = createHarm();

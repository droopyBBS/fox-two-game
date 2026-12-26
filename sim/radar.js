// What the radar sees. The antenna sweeps left and right; a target is painted as the beam
// crosses it, and its mark stays where it was painted until the next pass. No graphics code.
import { RADAR } from '../config/radar.js';
import { NOTCH } from '../config/bvr.js';
import { notched, notchApplies } from './notch.js';
import { helper } from './helper-calls.js';
import { sky } from './sky.js';

const DEG = 180 / Math.PI;
const wrap = (degrees) => ((degrees + 540) % 360) - 180; // to -180..180

// Where a target is from us: angle off the nose, distance, and whether the scope covers it.
function sight(own, target, range) {
  const north = target.north - own.north, east = target.east - own.east;
  const up = target.altitude - own.altitude;
  const flat = Math.hypot(north, east);
  const azimuth = wrap(Math.atan2(east, north) * DEG - own.heading);
  const distance = Math.hypot(flat, up);
  const inside = Math.abs(azimuth) <= RADAR.azimuth && distance <= range
    && Math.abs(Math.atan2(up, flat)) * DEG <= RADAR.elevation;
  return { azimuth, distance, inside };
}

// A start may ask for a range (metres); the radar takes it on its next update.
export const radarRequest = { range: null };
// In track-while-scan the jet it has bugged is not told it is locked (weapon-flight.js).
export const trackWhileScan = { on: false };

export function createRadar() {
  let antenna = -RADAR.azimuth; // degrees right of the nose
  let way = 1;
  let range = RADAR.range; // the top of the scope
  const contacts = new Map(); // by target number
  const offsets = new Map();  // how far right of the beam each target was last time
  const hiddenFor = new Map(); // seconds each has been in the notch (sim/notch.js)
  let tws = false;  // track-while-scan, else range-while-search
  let centre = 0;   // the middle of its narrower scan, degrees right of the nose

  function setMode(on) {
    tws = trackWhileScan.on = on;
    centre = 0;
  }

  // Where the narrow scan looks: after the bugged jet, or with none after the cursor.
  function steer(own, targets, bug, aim) {
    const was = centre;
    const room = RADAR.azimuth - RADAR.tws.azimuth;
    const at = contacts.has(bug) ? sight(own, targets[bug], range).azimuth : aim;
    centre = Math.max(-room, Math.min(room, at));
    antenna += centre - was;
  }

  // The antenna, one step: side to side over the whole cone, or over the narrow scan. The narrow one
  // moves with its middle, so turning your jet does not leave the beam behind.
  function sweep(dt) {
    const half = tws ? RADAR.tws.azimuth : RADAR.azimuth;
    let at = (tws ? antenna - centre : antenna) + way * (tws ? RADAR.tws.sweepSpeed : RADAR.sweepSpeed) * dt;
    if (Math.abs(at) >= half) {
      at = Math.sign(at) * half;
      way = -Math.sign(at);
    }
    antenna = tws ? centre + at : at;
  }

  // Has the bugged jet turned too hard since its last paint for the track to hold?
  function slipped(before, target) {
    if (!before?.velocity || target.vn === undefined || before.age <= 0) return false;
    const [vn, ve, vu] = before.velocity;
    return Math.hypot(target.vn - vn, target.ve - ve, target.vu - vu) / before.age > RADAR.tws.maxG * 9.80665;
  }

  // own: { north, east, altitude, heading }. targets: the same, heading in degrees too.
  // track: the number of the jet locked or bugged, and where the cursor is (degrees right of the nose).
  function update(dt, own, targets, { bug = null, aim = 0 } = {}) {
    if (radarRequest.range) {
      range = radarRequest.range;
      radarRequest.range = null;
    }
    const from = antenna;
    if (tws) steer(own, targets, bug, aim);
    sweep(dt);
    for (const contact of contacts.values()) contact.age += dt;
    if (dt > 0) {
      targets.forEach((target, i) => {
        if (target.down) { contacts.delete(i); return; } // shot down
        const { azimuth, distance, inside } = sight(own, target, range);
        // In the notch it is not painted again, and after a short coast the mark and any lock go.
        const hidden = target.vn !== undefined && notchApplies()
          && notched([own.north, own.east, own.altitude], [target.north, target.east, target.altitude], [target.vn, target.ve, target.vu]);
        const time = hidden ? (hiddenFor.get(i) ?? 0) + dt : 0;
        hiddenFor.set(i, time);
        if (time >= (tws ? RADAR.tws.coast : NOTCH.coast) && contacts.delete(i) && sky.fighting()) helper.say('YOUR RADAR NOTCHED');
        // Painted when the beam and the target pass each other, whichever of them moved.
        const offset = azimuth - antenna;
        const before = offsets.get(i) ?? azimuth - from;
        offsets.set(i, offset);
        if (before * offset > 0 || !inside || hidden) return;
        if (tws && i === bug && slipped(contacts.get(i), target)) { contacts.delete(i); return; }
        contacts.set(i, {
          id: i, // the same plane from one pass to the next
          azimuth, range: distance, altitude: target.altitude,
          course: wrap(target.heading - own.heading), // which way it flies, seen from our nose
          age: 0,
          velocity: target.vn === undefined ? null : [target.vn, target.ve, target.vu],
        });
      });
    }
    for (const [i, contact] of contacts) if (contact.age > RADAR.memory) contacts.delete(i);
  }

  // One step farther (+1) or closer (-1). Marks now off the scope go at once; new ones
  // appear as the antenna next passes them.
  function changeRange(step) {
    const next = RADAR.ranges[RADAR.ranges.indexOf(range) + step];
    if (!next) return;
    range = next;
    for (const [i, contact] of contacts) if (contact.range > range) contacts.delete(i);
  }

  return {
    update,
    changeRange,
    toggleMode: () => setMode(!tws),
    tws: () => tws,
    // The edges of the narrow scan, degrees, or null when it sweeps the whole scope.
    scan: () => (tws ? [centre - RADAR.tws.azimuth, centre + RADAR.tws.azimuth] : null),
    // The numbers of the targets it has that are still inside the scope this instant.
    seen: (own, targets) => [...contacts.keys()].filter((i) => !targets[i].down && sight(own, targets[i], range).inside),
    range: () => range,
    reset() {
      range = RADAR.range;
      setMode(false);
      contacts.clear();
      offsets.clear();
      hiddenFor.clear();
    },
    antenna: () => antenna,
    contacts: () => [...contacts.values()],
  };
}

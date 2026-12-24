// What the radar sees. The antenna sweeps left and right; a target is painted as the beam
// crosses it, and its mark stays where it was painted until the next pass. No graphics code.
import { RADAR } from '../config/radar.js';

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

export function createRadar() {
  let antenna = -RADAR.azimuth; // degrees right of the nose
  let way = 1;
  let range = RADAR.range; // the top of the scope
  const contacts = new Map(); // by target number
  const offsets = new Map();  // how far right of the beam each target was last time

  // own: { north, east, altitude, heading }. targets: the same, heading in degrees too.
  function update(dt, own, targets) {
    const from = antenna;
    antenna += way * RADAR.sweepSpeed * dt;
    if (Math.abs(antenna) >= RADAR.azimuth) {
      antenna = way * RADAR.azimuth;
      way = -way;
    }
    for (const contact of contacts.values()) contact.age += dt;
    if (dt > 0) {
      targets.forEach((target, i) => {
        if (target.down) { contacts.delete(i); return; } // shot down
        const { azimuth, distance, inside } = sight(own, target, range);
        // Painted when the beam and the target pass each other, whichever of them moved.
        const offset = azimuth - antenna;
        const before = offsets.get(i) ?? azimuth - from;
        offsets.set(i, offset);
        if (before * offset > 0 || !inside) return;
        contacts.set(i, {
          id: i, // the same plane from one pass to the next
          azimuth, range: distance, altitude: target.altitude,
          course: wrap(target.heading - own.heading), // which way it flies, seen from our nose
          age: 0,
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
    // The numbers of the targets it has that are still inside the scope this instant.
    seen: (own, targets) => [...contacts.keys()].filter((i) => !targets[i].down && sight(own, targets[i], range).inside),
    range: () => range,
    reset() {
      range = RADAR.range;
      contacts.clear();
      offsets.clear();
    },
    antenna: () => antenna,
    contacts: () => [...contacts.values()],
  };
}

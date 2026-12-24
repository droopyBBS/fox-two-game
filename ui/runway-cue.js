// Which way the runway is and how far: what the HUD and helmet display show. No graphics code.
import { F16 } from '../config/f16.js';

// data: { north, east, heading }. Aims at the south end, where you land heading north.
export function runwayCue({ north, east, heading }) {
  const toNorth = F16.runway.south - north, toEast = -east;
  const bearing = (Math.atan2(toEast, toNorth) * 180 / Math.PI + 360) % 360;
  const turn = ((bearing - heading + 540) % 360) - 180; // right is positive
  const miles = Math.hypot(toNorth, toEast) / 1852;
  const number = String(Math.round(bearing) % 360).padStart(3, '0');
  return {
    bearing,
    turn,
    miles,
    distance: `${miles < 100 ? miles.toFixed(1) : Math.round(miles)}NM`,
    // The arrow shows which way to turn; ^ means it is ahead.
    steer: Math.abs(turn) < 5 ? `^${number}^` : turn > 0 ? `${number}>` : `<${number}`,
  };
}

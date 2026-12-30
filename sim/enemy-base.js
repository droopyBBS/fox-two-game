// The enemy area, asked about: is each shelter, the runway and every defence destroyed, and what there is
// solid to fly into. The damage itself is in sim/ground-targets.js (shelters and defences are ground
// targets, so the cannon, bombs and targeting pod treat them like the column) and sim/enemy-runway.js.
// Restarting a flight resets both (sky.onReset). No graphics code.
import { ENEMY_BASE as B } from '../config/enemy-base.js';
import { groundTargets } from './ground-targets.js';
import { enemyRunway } from './enemy-runway.js';

const RAD = Math.PI / 180;
const shelters = groundTargets.base().filter((t) => t.kind === 'shelter');
const guns = groundTargets.base().filter((t) => t.kind !== 'shelter');

// A box in a shelter's own axes as [north0, north1, east0, east1, up0, up1]. Shelters face along a
// compass point, so the box stays square to the map.
function square({ north, east, heading }, [f0, f1, r0, r1, u0, u1]) {
  const cos = Math.round(Math.cos(heading * RAD)), sin = Math.round(Math.sin(heading * RAD));
  const n = [north + f0 * cos - r0 * sin, north + f1 * cos - r1 * sin];
  const e = [east + f0 * sin + r0 * cos, east + f1 * sin + r1 * cos];
  return [Math.min(...n), Math.max(...n), Math.min(...e), Math.max(...e), u0, u1];
}

const standing = B.hangars.map((h) => B.shelterParts.map((p) => square(h, p)));
const fallen = B.hangars.map((h) => B.rubbleParts.map((p) => square(h, p)));
const buildings = B.buildings.map((b) => [b.north - b.length / 2, b.north + b.length / 2, b.east - b.width / 2, b.east + b.width / 2, 0, b.height]);

// The solid list is asked for at every physics step near the base: built again only when a shelter falls.
let solids = [], solidFor = '';

export const enemyBase = {
  // Shelter i (the order of ENEMY_BASE.hangars) is destroyed.
  hangarDown: (i) => shelters[i].health <= 0,
  hangarId: (i) => shelters[i].id, // its number in sim/ground-targets.js, for the crash replay
  runwayDown: enemyRunway.down,
  defences: () => guns.map((t) => ({
    id: t.id, kind: t.kind, north: t.north, east: t.east, up: t.base + t.size.height / 2, down: t.health <= 0,
  })),
  down: () => groundTargets.base().every((t) => t.health <= 0) && enemyRunway.down(),
  // Everything solid there now, as [north0, north1, east0, east1, up0, up1], for crashing into.
  solids() {
    let now = '';
    for (const t of shelters) now += t.health <= 0 ? 'x' : 'o';
    if (now !== solidFor) {
      solidFor = now;
      solids = [...buildings, ...shelters.flatMap((t, i) => (t.health <= 0 ? fallen[i] : standing[i]))];
    }
    return solids;
  },
  // Is this place near enough for those to matter?
  near: (north, east) => Math.abs(north - B.north) < B.flat.north && Math.abs(east - B.east) < B.flat.east,
  reset() {
    groundTargets.resetBase();
    enemyRunway.reset();
  },
};

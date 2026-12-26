// Which jet is flown. Picking one puts its numbers (config/airframes.js) over the F-16's, in place,
// so every file that reads F16.mass, F16.fcs, PLAYER_HITBOX and so on sees them. Call it only when the
// flight restarts, never in the middle of one. No graphics code.
import { F16 } from '../config/f16.js';
import { PLAYER_HITBOX } from '../config/hitbox.js';
import { COCKPIT } from '../config/cockpit.js';
import { SWITCHES, INDICATORS } from '../config/switches.js';
import { GEAR_LIMIT } from '../config/gear-limit.js';
import { AUDIO } from '../config/audio.js';
import { GUN } from '../config/gun.js';
import { TGP } from '../config/tgp.js';
import { RADAR } from '../config/radar.js';
import { AIRFRAMES } from '../config/airframes.js';
import { FLAPS } from '../config/flaps.js';
import { CG, TYRES, HULL_PARTS } from '../config/landing-gear.js';
import { refreshGround } from './ground.js';
import { refreshBody } from './body-constants.js';

export const AIRFRAME_IDS = Object.keys(AIRFRAMES);
const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
const base = {
  f16: structuredClone(F16), hitbox: structuredClone(PLAYER_HITBOX), cockpit: structuredClone(COCKPIT),
  switches: structuredClone(SWITCHES), indicators: structuredClone(INDICATORS),
  gearLimit: structuredClone(GEAR_LIMIT), stall: structuredClone(AUDIO.stall), gun: structuredClone(GUN),
  tgp: structuredClone(TGP), flaps: structuredClone(FLAPS), radar: structuredClone(RADAR),
  ground: structuredClone({ cg: CG, tyres: TYRES, hull: HULL_PARTS }),
};
const swap = (list, items) => list.splice(0, list.length, ...structuredClone(items)); // the same array, new contents
let current = 'f16';

function put(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (plain(value) && plain(target[key])) put(target[key], value);
    else target[key] = structuredClone(value);
  }
}

// The values the picked jet has changed that an enemy's flying and shooting read live.
let changed = null;
function differences(target, source, out) {
  for (const key of Object.keys(target)) {
    if (!(key in source)) continue;
    const own = target[key], f16 = source[key];
    if (plain(own) && plain(f16)) differences(own, f16, out);
    else if (JSON.stringify(own) !== JSON.stringify(f16)) out.push({ target, key, own, f16 });
  }
  return out;
}

// Runs fn with the F-16's flight and gun numbers in place, whatever you fly: the enemy jets fly and
// shoot on those (sim/enemy-jets.js).
export function asF16(fn) {
  if (current === 'f16') return fn();
  changed ??= [...differences(F16, base.f16, []), ...differences(GUN, base.gun, []), ...differences(FLAPS, base.flaps, [])];
  for (const c of changed) c.target[c.key] = c.f16;
  refreshBody();
  try {
    return fn();
  } finally {
    for (const c of changed) c.target[c.key] = c.own;
    refreshBody();
  }
}

export function selectAirframe(id) {
  if (!AIRFRAMES[id]) return current;
  changed = null;
  put(F16, base.f16);
  put(PLAYER_HITBOX, base.hitbox);
  put(F16, AIRFRAMES[id].f16 ?? {});
  put(PLAYER_HITBOX, AIRFRAMES[id].hitbox ?? {});
  put(GEAR_LIMIT, base.gearLimit); // the speed that tears the gear off, and the stall warning's speeds
  put(GEAR_LIMIT, AIRFRAMES[id].gearLimit ?? {});
  put(AUDIO.stall, base.stall);
  put(AUDIO.stall, AIRFRAMES[id].stall ?? {});
  put(GUN, base.gun); // the cannon: its rounds refill at the restart (sim/gun.js)
  put(GUN, AIRFRAMES[id].gun ?? {});
  put(RADAR, base.radar); // the radar's range scales
  put(RADAR, AIRFRAMES[id].scope ?? {});
  put(TGP, base.tgp); // where the targeting pod hangs, and what the jet hides from it
  put(TGP, AIRFRAMES[id].tgp ?? {});
  put(FLAPS, base.flaps);
  put(FLAPS, AIRFRAMES[id].flaps ?? {});
  const ground = { ...base.ground, ...AIRFRAMES[id].ground }; // wheels, centre of gravity, hull points
  swap(CG, ground.cg);
  put(TYRES, ground.tyres);
  put(HULL_PARTS, ground.hull);
  refreshGround();
  // Where its controls are (config/f18-layout.js): the F-16's positions, with the jet's own put over them.
  const layout = AIRFRAMES[id].layout ?? {};
  put(COCKPIT, base.cockpit);
  swap(SWITCHES, layout.switches ?? base.switches);
  swap(INDICATORS, layout.indicators ?? base.indicators);
  put(COCKPIT, layout.cockpit ?? {});
  refreshBody();
  current = id;
  return id;
}

export const airframe = () => current;
// Where the radar picture and the text strip go, if the jet puts them somewhere else.
export const screenLayout = (id = current) => AIRFRAMES[id].layout ?? null;
export const airframeName = (id = current) => AIRFRAMES[id].name;
export const otherAirframe = () => AIRFRAME_IDS[(AIRFRAME_IDS.indexOf(current) + 1) % AIRFRAME_IDS.length];

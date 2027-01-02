// What the jet carries, station by station. `fitted` is what was picked on the loadout page;
// `slots` says which missiles are still on the rails in flight (a launch takes one off). A station
// with a twin adapter (F-18) has two slots, otherwise one. Each jet remembers its own picks.
// No graphics code.
import { STATIONS, DEFAULT_LOADOUT, TWIN, STORE_HANG, STORE_AHEAD } from '../config/loadout.js';
import { CG } from '../config/landing-gear.js';
import { COCKPIT } from '../config/cockpit.js';
import { airframe } from './airframe.js';

const fitted = {};   // jet id -> { station id: store or null }
const adapters = {}; // jet id -> { station id: true } where a twin adapter is picked
const left = {};     // jet id -> { station id: [true, ...] } what is still on the rails in flight
let version = 0;     // counts changes, so drawings know when to update
let loan = null;     // { jet, stations: { station id: store } } hung on for one start, over the picks

function fresh(id) {
  return Object.fromEntries(STATIONS[id].map((s) => {
    const usual = DEFAULT_LOADOUT[s.id.slice(0, -1)] ?? null;
    // A station that cannot carry the usual store takes its first other one, but never bombs unasked.
    return [s.id, usual === null || s.kinds.includes(usual) ? usual : s.kinds.find((k) => k !== 'gbu12') ?? null];
  }));
}
const picks = (id = airframe()) => (fitted[id] ??= fresh(id));
const twins = (id = airframe()) => (adapters[id] ??= {});
const lent = (station, id) => loan?.jet === id && station in loan.stations;
const store = (station, id) => (lent(station, id) ? loan.stations[station] : picks(id)[station]);
const full = (station, id) => Array(twins(id)[station] ? 2 : 1).fill(store(station, id) !== null);
const rails = (id = airframe()) => (left[id] ??= Object.fromEntries(STATIONS[id].map((s) => [s.id, full(s.id, id)])));
const rounds = (station, id) => rails(id)[station].filter(Boolean).length;
const refill = (station, id) => { rails(id)[station] = full(station, id); version++; };

export const loadout = {
  stations: (id = airframe()) => STATIONS[id],
  // The store on a station (or null), as picked.
  fitted: (station, id = airframe()) => store(station, id),
  // Hang stores on a jet for one start, leaving its own picks alone (null takes them off). A loan
  // already there stays as it is, so a restart of the same start keeps a change made on the loadout page.
  lend(stations, id = airframe()) {
    if (!stations) {
      if (!loan) return;
      const was = loan.jet;
      loan = null;
      this.rearm(was);
      return;
    }
    if (loan && loan.jet !== id) this.lend(null); // left behind on another jet
    if (!loan) {
      loan = { jet: id, stations: { ...stations } };
      this.rearm(id);
    }
  },
  // Whether a twin adapter is picked on that station.
  twin: (station, id = airframe()) => !!twins(id)[station],
  // The store still on a station in flight (null when all gone).
  on: (station, id = airframe()) => (rounds(station, id) ? store(station, id) : null),
  // Which missile places of a station are filled: [true] or [true, false] for a twin adapter.
  // `picked` gives what was picked on the loadout page instead of what is left in flight.
  slots: (station, id = airframe(), picked = false) => (picked ? full(station, id) : rails(id)[station]),
  // A press on the loadout page: the next store that station may hold, then empty, then the first again.
  cycle(station, id = airframe()) {
    const s = STATIONS[id].find((x) => x.id === station);
    if (!s) return;
    const now = store(station, id);
    const next = now === null ? s.kinds[0] : s.kinds[s.kinds.indexOf(now) + 1] ?? null;
    (lent(station, id) ? loan.stations : picks(id))[station] = next;
    refill(station, id);
  },
  // A press on an adapter button: put the twin adapter on, or take it off. False where none fits.
  toggleTwin(station, id = airframe()) {
    if (!STATIONS[id].find((x) => x.id === station)?.twin) return false;
    twins(id)[station] = !twins(id)[station];
    refill(station, id);
    return true;
  },
  // How many of a store are still on the rails.
  count(type, id = airframe()) {
    return STATIONS[id].reduce((n, s) => n + (store(s.id, id) === type ? rounds(s.id, id) : 0), 0);
  },
  // The station the next launch of a store comes from, or null when none is left. It is on the side
  // with more of that store, so the jet stays balanced.
  next(type, id = airframe()) {
    const mine = STATIONS[id].filter((s) => store(s.id, id) === type && rounds(s.id, id));
    if (!mine.length) return null;
    const weight = (side) => mine.filter((s) => s.side === side).reduce((n, s) => n + rounds(s.id, id), 0);
    const side = weight(-1) > weight(1) ? -1 : 1;
    return mine.find((x) => x.side === side) ?? mine[0];
  },
  // Takes one off for a launch. Returns { station, at: [forward, right, down] from the centre of gravity } or null.
  take(type, id = airframe()) {
    const s = this.next(type, id);
    if (!s) return null;
    const slot = rails(id)[s.id].lastIndexOf(true);
    rails(id)[s.id][slot] = false;
    version++;
    const [x, y, z] = s.at;
    const twin = twins(id)[s.id];
    const across = twin ? (slot ? 1 : -1) * TWIN.spread : 0; // the outer missile of a pair is the second
    return { station: s.id, at: [CG[2] - z + (STORE_AHEAD[type] ?? 0), x + across - CG[0], CG[1] - (y - (twin ? TWIN.drop : 0) - (STORE_HANG[type] ?? 0) - COCKPIT.railDrop)] };
  },
  // Back to what was picked: a restart.
  rearm(id = airframe()) {
    for (const s of STATIONS[id]) rails(id)[s.id] = full(s.id, id);
    version++;
  },
  version: () => version,
};

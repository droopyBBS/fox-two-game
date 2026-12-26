// The radar warning receiver: whoever threatens you reports here, the scope (cockpit/page-rwr.js) and
// the sounds read it. Knows nothing of any one jet or fight. No graphics code.
//   report(source, threats): replaces that source's list; call it each physics step while you have any.
//     threat: { id, label: any short string ('16', '29', 'M' ...), state: 'search' | 'track' | 'launch'
//     | 'missile', north, east, altitude, shot }  shot: with 'launch', a number that rises with each new
//     missile it is guiding, so a second launch is heard too
//   list(own): own { north, east, altitude, heading (radians) } -> [{ label, state, bearing (degrees off
//     the nose, -180..180), strength (0 outer edge .. 1 middle), priority (1 is the worst), age }]
//   takeEvent(): 'new' | 'lock' | 'launch' | null, once, the most urgent since the last time.
import { RWR } from '../config/bvr.js';
import { clock } from './traffic.js';

const RANK = { search: 0, track: 1, launch: 2, missile: 3 };
const EVENTS = ['new', 'lock', 'launch']; // least urgent first

const sources = new Map(); // by name: that source's threats
const known = new Map();   // by source and id: { since, seen, state }
let event = null;

const raise = (name) => { if (EVENTS.indexOf(name) > EVENTS.indexOf(event)) event = name; };

// What a threat in this state sounds like when it was in `was` (null: not heard of).
function heard(was, state) {
  if (state === was) return null;
  if (state === 'launch' || state === 'missile') return 'launch';
  if (state === 'track') return was && RANK[was] > RANK.track ? null : 'lock';
  return was ? null : 'new';
}

export const rwr = {
  report(source, threats) {
    const now = clock.seconds;
    for (const threat of threats) {
      const key = `${source}|${threat.id}`;
      let k = known.get(key);
      if (!k || now - k.seen > RWR.forget) known.set(key, (k = { since: now, seen: now, state: null }));
      const sound = heard(k.state, threat.state);
      if (sound) raise(sound);
      if (threat.shot > (k.shot ?? 0)) { // another missile on its way, though the state is still 'launch'
        raise('launch');
        k.shot = threat.shot;
      }
      k.state = threat.state;
      k.seen = now;
    }
    sources.set(source, threats);
  },
  list(own) {
    const out = [];
    for (const [source, threats] of sources) {
      for (const t of threats) {
        const north = t.north - own.north, east = t.east - own.east;
        const turn = ((Math.atan2(east, north) - own.heading) * 180) / Math.PI;
        const near = Math.max(0, 1 - Math.hypot(north, east, t.altitude - own.altitude) / RWR.far);
        out.push({
          key: `${source}|${t.id}`, // which threat this is, from one call to the next
          label: t.label, state: t.state,
          bearing: ((((turn + 180) % 360) + 360) % 360) - 180,
          strength: Math.min(1, RWR.strength[t.state] + RWR.nearer * near),
          priority: 0,
          age: clock.seconds - known.get(`${source}|${t.id}`).since,
        });
      }
    }
    [...out].sort((a, b) => RANK[b.state] - RANK[a.state] || b.strength - a.strength)
      .forEach((symbol, i) => { symbol.priority = i + 1; });
    return out;
  },
  takeEvent() {
    const was = event;
    event = null;
    return was;
  },
  clear() {
    sources.clear();
    known.clear();
    event = null;
  },
};

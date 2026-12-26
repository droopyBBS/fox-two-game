// The A-10's missile warning system: unlike the F-16's receiver it sees any missile launch, heat seekers
// as well as radar missiles, and shows it as M on the warning scope. The scope gets it through sim/rwr.js. No graphics code.
import { rwr } from './rwr.js';
import { airframe } from './airframe.js';
import { closing } from './missile-warning.js';

const ids = new WeakMap(); // missile -> its number on the scope
let next = 0;

// Call every physics step. missiles: the enemy's in the air. me: your body (sim/bandit.js), or null
// when you are out of the jet.
export function warnMissiles(missiles, me) {
  const seen = airframe() === 'a10' && me ? missiles.filter((m) => m.target !== null && closing(m, me)) : [];
  rwr.report('maws', seen.map((m) => {
    if (!ids.has(m)) ids.set(m, next++);
    return { id: ids.get(m), label: 'M', state: 'missile', north: m.n, east: m.e, altitude: m.u };
  }));
}

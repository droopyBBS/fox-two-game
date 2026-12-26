// What the F-16's threat warning controls do to the warning receiver (sim/rwr.js): which threats the
// scope shows, where its diamond sits and which lights are lit. No graphics code.
import { RWR_PANEL } from '../config/rwr-panel.js';
import { clock } from './traffic.js';
import { rwr } from './rwr.js';

const ANYWHERE = { north: 0, east: 0, altitude: 0, heading: 0 }; // the lights need only the states
const launching = (t) => t.state === 'launch' || t.state === 'missile';

function create() {
  let power, priority, picked, sepUntil, testUntil;
  let order = [];           // keys of the threats on the scope, worst first
  let fired = new Set();    // those already launching, so a new launch is noticed

  function reset() {
    power = true;
    priority = false;
    picked = null;
    sepUntil = testUntil = -Infinity;
    order = [];
    fired = new Set();
  }
  reset();

  // HANDOFF: the diamond moves to the next threat down, and after the last back to the worst.
  function handOff() {
    if (!order.length) return;
    const next = order[(Math.max(0, order.indexOf(picked)) + 1) % order.length];
    picked = next === order[0] ? null : next;
  }

  // A launch ends the self test, and a new one takes the diamond back.
  function watch(list) {
    const now = list.filter(launching);
    if (now.length) testUntil = -Infinity;
    if (now.some((t) => !fired.has(t.key) && t.key !== picked)) picked = null;
    fired = new Set(now.map((t) => t.key));
  }

  return {
    reset,
    operate(id) {
      if (id === 'twaPower') {
        power = !power;
        picked = null;
        sepUntil = testUntil = -Infinity;
        return;
      }
      if (!power) return;
      if (id === 'twMode') priority = !priority;
      if (id === 'twSep') sepUntil = clock.seconds + RWR_PANEL.separate;
      if (id === 'twTest') testUntil = clock.seconds + RWR_PANEL.test;
      if (id === 'twHandoff') handOff();
    },
    power: () => power,

    // list: rwr.list(own). Returns what the scope shows: { list, separate, test }, the list cut to the
    // mode's size, worst first, each with `diamond`.
    scope(list) {
      if (!power) return { list: [], separate: false, test: false };
      watch(list);
      const shown = [...list].sort((a, b) => a.priority - b.priority).slice(0, priority ? RWR_PANEL.priority : RWR_PANEL.open);
      order = shown.map((t) => t.key);
      if (!order.includes(picked)) picked = null;
      return {
        list: shown.map((t) => ({ ...t, diamond: picked ? t.key === picked : t.priority === 1 })),
        separate: clock.seconds < sepUntil,
        test: clock.seconds < testUntil,
      };
    },

    // Which lights are lit. powered: the jet gives the receiver electricity.
    lamps(powered) {
      const on = powered && power;
      const list = on ? rwr.list(ANYWHERE) : [];
      watch(list);
      const test = on && clock.seconds < testUntil;
      const flash = Math.floor(clock.seconds * RWR_PANEL.launchHz * 2) % 2 === 0;
      return {
        handoff: test || (on && picked !== null),
        launch: test || (flash && list.some(launching)),
        priority: test || (on && priority),
        open: test || (on && !priority),
        unknown: test, // nothing here is unknown to the receiver
        test,
        sep: test || (on && clock.seconds < sepUntil),
        search: test,
        activity: test || list.length > 0,
        low: test,
        power: on,
      };
    },
  };
}

export const rwrPanel = create();

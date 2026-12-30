// What is to be heard at this moment of the crash replay, from where the camera is: how loud each
// running sound (engines, cannon, rocket motors) is, and which single sounds (bangs, launches,
// flares) go off. It only works it out: audio/replay-sound.js plays it. No graphics or sound code.
//
// sources: [{ events: [{ t, kind, at, ... }], voices: (t, held) => [{ voice, at, power }] }], either
// may be left out. t is the recording's time, at is [north, east, up] in metres
// (sim/replay-sound-sources.js makes them).
import { REPLAY_SOUND as S } from '../config/replay-sound.js';
import { DEFENCES } from '../config/defences.js';
import { BOOM } from '../config/booms.js';
import { loudnessAt } from './booms.js';

const far = (at, ears) => Math.hypot(at[0] - ears[0], at[1] - ears[1], at[2] - ears[2]);
const fade = (near, metres) => near / (near + metres);

const RUNNING = {
  engineMine: (d) => S.engine.loud * fade(S.near.engine, d),
  engineOther: (d) => S.engine.loud * fade(S.near.engine, d),
  gunMine: (d) => fade(S.near.gun, d),
  gunOther: (d) => fade(S.near.gun, d),
  motor: (d) => fade(S.near.motor, d),
  flak: (d) => (d < DEFENCES.sound.far ? fade(DEFENCES.sound.near, d) : 0), // as in flight
};

export function createReplaySounds() {
  let sources = [], events = [];
  let from = 0, last = 0;

  // How late the event reaches the camera, and how loud it is by then.
  function hear(e, ears) {
    const metres = far(e.at, ears);
    const boom = e.kind === 'boom' ? BOOM.kinds[e.boom] : null;
    return {
      delay: Math.min(boom?.longest ?? S.latest, metres / S.speedOfSound),
      gain: boom ? boom.loud * loudnessAt(metres) : fade(S.near[e.near ?? e.kind], metres),
    };
  }

  return {
    // Before the replay. start: the recording's time it starts at.
    load(list, start) {
      sources = list;
      events = list.flatMap((s) => s.events ?? []).map((e) => ({ ...e, due: null }));
      from = start;
      last = from - 1e-6;
    },
    // Each frame. t, held: the moment replayed. speed: 0 stopped, negative backwards. ears: the camera.
    // Returns { voices: { name: { gain, power } }, shots: [event with gain], cut }. cut: single sounds
    // still ringing are to stop.
    frame(t, held, speed, ears) {
      const now = t + held;
      const forward = speed > 1e-3;
      const voices = {};
      for (const name of Object.keys(RUNNING)) voices[name] = { gain: 0, power: 0 };
      const shots = [];

      for (const e of events) {
        if (e.t > now) { e.due = null; continue; } // rewound to before it: it will happen again
        if (!forward) continue;
        // It has just happened: note when it gets to the camera, and how loud.
        if (e.due === null && e.t > last) {
          const { delay, gain } = hear(e, ears);
          e.due = e.t + delay;
          e.gain = gain;
        }
        if (e.due !== null && e.due > last && e.due <= now) shots.push(e);
      }
      last = now <= from + 1e-6 ? from - 1e-6 : now; // back at the start: what is there happens again

      if (speed !== 0) {
        const quiet = Math.max(0, 1 - held / S.fade);
        for (const source of sources) {
          for (const v of source.voices?.(t, held) ?? []) {
            const engine = v.voice.startsWith('engine');
            if (!forward && !engine) continue; // backwards, guns and rockets would only garble
            let gain = RUNNING[v.voice](far(v.at, ears));
            if (engine) gain *= quiet * (forward ? 1 : S.rewind);
            if (gain > voices[v.voice].gain) voices[v.voice] = { gain, power: v.power ?? 0 };
          }
        }
      }
      return { voices, shots, cut: !forward };
    },
    clear() { sources = []; events = []; },
  };
}

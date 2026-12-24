// A crash in progress: flames over the view, black, then a replay of the last seconds from
// off to the side, then time to start again. flight-loop.js calls it; crash-view.js draws it.
import { createRecorder, phaseAt } from './sim/crash-replay.js';
import { createCrashView } from './world/crash-view.js';
import { CRASH } from './config/crash.js';

const POSES = () => new Float64Array(7);

export function createCrash(jet, plane, world) {
  const recorder = createRecorder(CRASH.replay);
  const view = createCrashView(jet, world);
  const pose = POSES(), earlier = POSES();
  let time = -1;      // seconds since the crash; negative while flying
  let replay = 0;     // seconds of flight there is to replay
  let phase = null;
  let hit = false;    // the replayed impact has been shown
  let lag = 0;        // how long ago the moment being shown was, for things that fly on past a crash

  function begin() {
    time = 0;
    phase = 'fire';
    hit = false;
    replay = Math.min(CRASH.replay, recorder.seconds());
    recorder.at(recorder.seconds(), pose);
    recorder.at(recorder.seconds() - 0.25, earlier);
    view.start(pose, earlier);
  }

  // Returns true when the crash is over and it is time to start again.
  function advance(dt) {
    time += dt;
    const was = phase;
    phase = phaseAt(time, replay);
    if (phase === 'done') return true;
    if (phase === 'replay' && was !== 'replay') view.replayStarts();
    const start = { fire: 0, black: CRASH.fire, replay: CRASH.fire + CRASH.black, hold: CRASH.fire + CRASH.black + replay }[phase];
    if (phase === 'hold' && !hit) { hit = true; view.impact(pose); }
    view.update(phase, time - start, dt);
    return false;
  }

  // Draws the replay. True if it did, and the usual drawing of the jet should be skipped.
  function place() {
    if (phase !== 'replay' && phase !== 'hold') return false;
    const seen = phase === 'hold' ? replay : time - CRASH.fire - CRASH.black;
    const from = recorder.seconds() - replay;
    lag = time + replay - Math.min(seen, replay);
    view.place(recorder.at(from + Math.min(seen, replay), POSES()), plane);
    return true;
  }

  function reset() {
    time = -1;
    phase = null;
    lag = 0;
    recorder.clear();
    view.reset();
  }

  return {
    record: (state) => recorder.record(state),
    lag: () => lag,
    begin, advance, place, reset,
    active: () => time >= 0,
    phase: () => (time >= 0 ? phase : null),
    replaying: () => phase === 'replay' || phase === 'hold',
  };
}

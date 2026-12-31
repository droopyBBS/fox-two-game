// A crash, or an ejection that killed you, in progress: flames over the view (none for the ejection), black, then a replay of the last seconds that follows
// your jet and holds at its end until Skip or Done; it can be paused, rewound and slowed (sim/replay-playback.js). flight-loop.js calls it; sim/replay-*.js record
// and place the camera, world/crash-view.js draws it, ui/replay-buttons.js has the button.
//
// More to be replayed is added from its own file: make a track on `timeline` (sim/replay-timeline.js)
// and hand add() a part { step(), show(t) }: step records one physics step of flight, show draws
// the replay at time t, which may be any time, in any order (held: seconds it has stood at its end).
// A part may also have reset(), for a new flight, subjects(from, to): more for the camera to
// follow, as sim/replay-subjects.js makes them, prepare(from, to): build models, on the black screen,
// sounds(from, to): what of it is heard (sim/replay-sound-sources.js),
// and ending(from, to): if the recording ends some other way than your jet crashing, { you: what to
// follow as yourself, hit: { t, burst } of your empty jet, or null } (replay-ejection-flight.js).
import { createTimeline } from './sim/replay-timeline.js';
import { createJetTrack } from './sim/replay-jet.js';
import { flyOn } from './sim/replay-tail.js';
import { createChasePath } from './sim/replay-camera.js';
import { phaseAt } from './sim/crash-replay.js';
import { createViewSwitch } from './sim/replay-views.js';
import { createOrbit } from './sim/replay-orbit.js';
import { createPlayback } from './sim/replay-playback.js';
import { STEP } from './sim/flight.js';
import { heightAt } from './sim/terrain.js';
import { createCrashView } from './world/crash-view.js';
import { createReplayButtons } from './ui/replay-buttons.js';
import { showLive } from './world/live-layer.js';
import { createReplaySounds } from './sim/replay-sound.js';
import { jetSounds } from './sim/replay-sound-sources.js';
import { CRASH } from './config/crash.js';

export function createCrash(jet, plane, world) {
  const timeline = createTimeline(CRASH.replay.seconds, STEP);
  const mine = createJetTrack(timeline);
  const view = createCrashView(jet, world);
  const buttons = createReplayButtons(jet);
  const parts = [];
  let time = -1;      // seconds since the crash; negative while flying
  let phase = null;
  let from = 0;       // the recording's time where the replay starts
  let length = 0;     // seconds there are to replay
  let head = 0;       // how far into them the replay is
  let after = 0;      // seconds held at its end
  let followed = [];  // what the camera can follow: { id, label, exists?(t), path }, you first
  const views = createViewSwitch(CRASH.views);
  const orbit = createOrbit(CRASH.orbit);
  const playback = createPlayback(CRASH.playback);
  const sounds = createReplaySounds();
  let ending = null; // null: your jet crashed with you in it
  let skipped = false;
  let left = null; // the empty jet as you died, if it had not hit yet
  let tail = null; // and its fall from then (sim/replay-tail.js)

  // Your jet at any time: after your death, flown on without you.
  const jetAt = (t) => {
    const end = from + length;
    if (t <= end) return mine.read(t);
    const last = mine.read(end);
    return tail ? { ...last, pose: tail.pose(t - end) } : last;
  };
  const jetPose = (t) => jetAt(t).pose;
  // For the camera that watches the empty jet: how far it has gone since the recording ended.
  function fallen(held) {
    if (!tail || held <= 0) return null;
    const then = jetPose(from + length), now = jetPose(from + length + Math.min(held, tail.hit?.after ?? Infinity));
    return [now[0] - then[0], now[1] - then[1], now[2] - then[2]];
  }

  // empty: leftJet() of the jet you left, if it is still in the air.
  function begin(empty = null) {
    left = empty;
    tail = null;
    time = head = after = 0;
    phase = 'fire';
    skipped = false;
    from = timeline.start();
    length = timeline.now() - from;
    const to = timeline.now();
    const more = parts.flatMap((part) => part.subjects?.(from, to) ?? []);
    ending = parts.map((part) => part.ending?.(from, to)).find(Boolean) ?? null;
    const own = ending ? [ending.you, { id: 'jet', label: 'Empty jet', from, to, sample: jetPose, drift: fallen }]
      : [{ id: 'me', label: 'My jet', from, to, sample: jetPose }];
    followed = [...own, ...more].map((s) => {
      const camera = { ...CRASH.replay, ...s.camera };
      return { ...s, path: createChasePath(s.sample, s.from, s.to, camera, heightAt), turn: camera.maxTurn * Math.PI / 180 };
    });
    views.reset();
    orbit.reset();
    playback.reset();
    buttons.hide();
    view.start(Float64Array.from(jetPose(ending?.hit?.t ?? to))); // where it hit
  }

  const there = (v) => v.exists?.(from + head) ?? true;
  const followedNow = () => followed.find((v) => v.id === views.current()) ?? followed[0];
  function camera() {
    const v = followedNow(), at = v.path.at(from + head, after, orbit.spot), moved = v.drift?.(after);
    if (!moved) return at;
    const north = at.north + moved[0], east = at.east + moved[1];
    return { north, east, altitude: Math.max(at.altitude + moved[2], heightAt(north, east) + CRASH.replay.minAbove), heading: at.heading };
  }

  // The buttons: the things to follow (each keeps its place while it is not there), then Skip or
  // Done; and in a row under them the playing of it.
  function buttonList() {
    const done = { id: 'skip', label: phase === 'hold' ? 'Done' : 'Skip' };
    if (!replaying()) return [done];
    const watch = followed.length < 2 ? [] : followed.map((v) => ({ id: v.id, label: v.label, on: views.wanted() === v.id, hidden: !there(v) }));
    const still = playback.paused();
    return [...watch, done,
      { id: 'rewind', label: 'Rewind', on: playback.back(), row: 1 },
      { id: 'pause', label: still ? 'Play' : 'Pause', on: still, row: 1 },
      { id: 'slow', label: playback.slow() ? 'Normal' : 'Slow', on: playback.slow(), row: 1 }];
  }
  const status = () => (replaying() ? { label: playback.label(phase === 'hold'), seconds: head, length } : null);

  // A desktop key for playing the replay. True if it was one.
  function key(code) {
    const id = Object.keys(CRASH.playback.keys).find((k) => CRASH.playback.keys[k] === code);
    return !!id && replaying() && playback.press(id);
  }

  // The desktop's key: the next thing there is to follow.
  function cycle() {
    if (!replaying()) return;
    const list = followed.filter(there);
    views.pick(list[(list.findIndex((v) => v.id === views.wanted()) + 1) % list.length].id);
  }

  // hands: the controllers, for the buttons and the right stick. keys: { x, y }, the desktop's J L
  // and U K standing for that stick. Returns true when it is time to start again.
  function advance(dt, hands, keys) {
    time += dt;
    buttons.show(buttonList(), status());
    const pressed = buttons.update(hands);
    if (pressed === 'skip' || skipped) return true;
    if (pressed && !playback.press(pressed)) views.pick(pressed);
    if (replaying()) {
      // Gone from the replay (the missile, a while after it hit): back to your jet.
      if (!followed.some((v) => v.id === views.wanted() && there(v))) views.pick('me');
      views.step(dt);
      const hand = hands.right?.thumbPress ? null : hands.right; // pushing the stick in wobbles it
      orbit.step(dt, hand?.thumbX || keys?.x || 0, -(hand?.thumbY ?? 0) || keys?.y || 0);
    }
    const was = phase;
    if (was === 'replay' || was === 'hold') {
      const v = followedNow();
      ({ head, after } = playback.step(dt, head, after, length, (h) => v.path.at(from + h).heading, v.turn));
    }
    phase = phaseAt(time, head, length);
    if (phase === 'black' && was !== 'black') {
      const to = from + length;
      for (const part of parts) part.prepare?.(from, to);
      if (ending && !ending.hit && left) {
        tail = flyOn(left, CRASH.replay.tail);
        if (tail.hit) {
          ending = { ...ending, hit: { t: to + tail.hit.after, burst: tail.hit.burst } };
          view.start(Float64Array.from(jetPose(ending.hit.t))); // where it will hit
        }
      }
      sounds.load([jetSounds(jetAt, from, to, ending), ...parts.flatMap((part) => part.sounds?.(from, to) ?? [])], from);
    }
    const showing = phase === 'replay' || phase === 'hold';
    // The explosion's age: from the crash until the replay, then from where the replay reaches it.
    // After an ejection the jet hits (if it does) somewhere in the replay, and only there.
    let blast = phase === 'replay' ? -1 : phase === 'hold' ? after : time;
    if (ending) blast = showing && ending.hit?.burst ? Math.max(-1, head + after + from - ending.hit.t) : -1;
    view.update(phase, showing ? time - CRASH.fire - CRASH.black : phase === 'black' ? time - CRASH.fire : time, dt, views.dim(), blast, !!ending);
    return false;
  }

  const replaying = () => phase === 'replay' || phase === 'hold';
  // Your jet, as being replayed. After an ejection it goes on while the replay stands at its end.
  const seen = () => (replaying() ? jetAt(from + head + (ending ? after : 0)) : null);

  // Draws the replay. True if it did, and the usual drawing of the jet should be skipped.
  // paused: the menu is open, over where the button floats.
  function place(paused) {
    if (paused) buttons.hide();
    const now = seen();
    if (!now) return false;
    const gone = ending ? from + head + after >= (ending.hit?.t ?? Infinity) : phase === 'hold';
    view.place(camera(), now.pose, plane, gone);
    showLive(world, false); // the fight goes on behind the replay, out of sight
    for (const part of parts) part.show?.(from + head, after);
    return true;
  }

  // What is to be heard of the replay now (audio/replay-sound.js), from the camera. Null out of one.
  // paused: the menu is open.
  function sound(paused) {
    if (!replaying()) return null;
    const at = camera();
    return sounds.frame(from + head, after, paused ? 0 : playback.speed(), [at.north, at.east, at.altitude]);
  }

  function reset() {
    time = -1;
    sounds.clear();
    phase = null;
    ending = left = tail = null;
    timeline.clear();
    buttons.hide();
    view.reset();
    showLive(world, true);
    for (const part of parts) part.reset?.();
  }

  return {
    timeline,
    add: (part) => parts.push(part),
    // After each physics step of flight. stick: what the jet was flown with on it.
    record(aircraft, stick) {
      timeline.tick(STEP);
      mine.write(aircraft, stick);
      for (const part of parts) part.step?.(aircraft, stick);
    },
    begin, advance, place, reset, cycle, key, sound,
    // The replay's moment (the recording's time, and seconds stood at the end) and how fast it is
    // going: 0 stopped, negative backwards. Null out of a replay.
    moment: () => (replaying() ? { t: from + head, held: after, speed: playback.speed() } : null),
    skip: () => { if (time >= 0) skipped = true; },
    active: () => time >= 0,
    // For the sounds and warnings. 'death' for an ejection that killed you: your jet's bangs are not for it.
    phase: () => (ending && phase ? 'death' : phase),
    // The screen has gone black, or is past that.
    covered: () => time >= 0 && phase !== 'fire' && phase !== null,
    replaying,
    // The jet's surfaces at the moment being replayed, or null.
    surfaces: () => seen()?.surfaces ?? null,
    // What the jet and the land are drawn from: now, or in a replay the past, where the camera is.
    shown(r, controls) {
      const past = seen();
      if (!past) return { north: r.north, east: r.east, gear: r.gear, power: r.power, controls, rate: 1 };
      const { gear, power, stick } = past;
      const { north, east } = camera();
      // rate: how fast the drawn jet's own movements (its flame) are to go.
      return { north, east, gear, power, controls: { ...controls, state: { ...controls.state, ...stick } }, rate: Math.abs(playback.speed()) };
    },
  };
}

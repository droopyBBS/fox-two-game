// The boom operator on the radio: the answer to your request (his heading and altitude), the
// speed to set, the distance calls as you close, the wave off, the breakaway and "tank is full".
// What he can see comes from sim/refuel-state.js. No graphics or sound code.
import { headingCall, speedCall } from './boom-words.js';
import { airRefuel } from '../sim/refuel-state.js';
import { REFUEL } from '../config/refuel.js';

const R = REFUEL.radio;
const FEET = 3.28084, DEG = 180 / Math.PI;

export function createBoomRadio(shared = airRefuel) {
  let s;
  // The practice start: you have already checked in, and are too close to need the speed.
  function reset() {
    s = { on: shared.practice, speedSaid: shared.practice, waved: null, next: null, connected: false, breakaways: shared.breakaways };
  }
  reset();

  // Whether a press that does not say what it wants (no microphone) is meant for him.
  // An open door counts only with the gear up: with it down you are asking the tower to land.
  const wants = (r) => !!shared.info && !r.onGround && (shared.info.connected || (shared.open() && !(r.gear > 0) && !r.gearOff) || shared.info.range < R.autoRange);

  // Whether this request is his and not the tower's.
  const takes = (request, r) => !!shared.info && (request === 'boom' || request === 'thanks'
    || ((request === 'auto' || request === 'unclear') && wants(r)));

  function asked(request, i, calls) {
    if (request === 'auto') {
      request = i.connected ? 'thanks' : 'boom';
      calls.push(request === 'thanks' ? 'askThanks' : 'askBoom');
    }
    if (request === 'unclear') calls.push('boomSayAgain');
    else if (request === 'thanks') {
      if (i.connected) shared.disconnect();
      shared.hold = true;
      s.on = false;
      s.waved = null;
    } else {
      shared.hold = false;
      // A new check-in, unless he is only being asked again where he is.
      if (!s.on) { s.speedSaid = false; s.next = null; }
      s.on = true;
      s.waved = null;
      calls.push(headingCall(i.tanker.heading * DEG, i.tanker.altitude * FEET));
    }
  }

  function offLine(i) {
    const W = R.waveOff;
    return Math.abs(i.right) > W.right + W.share * Math.max(0, i.aft) || i.up > W.high || i.up < -W.low || i.aft < -W.ahead;
  }

  // Too fast, or not lined up: waved off until you drop back.
  function judge(i, calls) {
    const W = R.waveOff;
    if (s.waved !== null) {
      if (i.range > Math.max(W.clear, s.waved + 15)) {
        s.waved = null;
        shared.hold = false;
      }
      return;
    }
    if (i.range > W.from || i.closure <= 0.3) return;
    if (i.closure <= W.slow + W.far * i.range && !(i.range < W.lineUpFrom && offLine(i))) return;
    s.waved = i.range;
    s.next = null;
    shared.hold = true;
    calls.push('waveOff');
  }

  // The distance calls, only while you are behind him.
  function distance(i, heading, calls) {
    // The tanker's heading only ever falls as it turns, so wrap it both ways.
    const turned = Math.abs(((((heading - i.tanker.heading * DEG) % 360) + 540) % 360) - 180);
    const behind = i.aft > 0 && Math.abs(i.right) < Math.max(30, i.aft) && Math.abs(i.up) < Math.max(30, i.aft) && turned < 45;
    const feet = i.range * FEET, marks = R.feet;
    if (s.next === null) {
      if (!behind) return;
      s.next = marks.findIndex((m) => m < feet);
      if (s.next < 0) s.next = marks.length;
    }
    while (s.next > 0 && feet > marks[s.next - 1] * 1.15 + 5) s.next--; // dropped back: they count again
    let crossed = null;
    while (s.next < marks.length && feet <= marks[s.next]) crossed = marks[s.next++];
    if (crossed !== null && behind && i.closure > 0) calls.push(`dist${crossed}`);
  }

  // Every frame while the radio is live. request: 'boom', 'thanks', 'auto', 'unclear' or nothing,
  // and only one that takes() said was his. Returns the calls to make now.
  function step({ r, powered, request }) {
    const i = shared.info;
    if (!i) return [];
    const calls = [];
    if (request && powered) asked(request, i, calls);
    if (shared.breakaways !== s.breakaways) {
      s.breakaways = shared.breakaways;
      calls.push('boomBreakaway');
    }
    if (s.connected && !i.connected && i.level >= REFUEL.full) {
      calls.push('boomFull');
      s.on = false;
      shared.hold = true; // the burn soon makes room again: not until you drop back or ask
    }
    s.connected = i.connected;
    if (shared.hold && !s.on && s.waved === null && i.range > R.rejoin) shared.hold = false;
    if (s.on && !i.connected && i.level < REFUEL.full) {
      if (!s.speedSaid && i.range < R.speedAt) {
        s.speedSaid = true;
        calls.push(speedCall(i.knots));
      }
      judge(i, calls);
      if (s.waved === null) distance(i, r.heading, calls);
    }
    return powered ? calls : [];
  }

  return { reset, takes, wants, step };
}

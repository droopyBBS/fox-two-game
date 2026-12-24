// The two lessons: what each step waits for, and moving on. No graphics or sound code.
// The words for each step are in config/tutorial.js under the same id.
import { F16 } from '../config/f16.js';

const { south, north, halfWidth } = F16.runway;
const READ = 7; // seconds for a step that only tells you something
const PAUSE = 1.5; // at least this long on every step, so lines are not cut off at once

// c: { r, controls (state), startup (state), cleared (from the tower) }
const flying = [
  { id: 'flyWelcome', after: READ },
  { id: 'flyThrottle', done: (c) => c.controls.throttle > 0.75 },
  { id: 'flyBrake', done: (c) => c.controls.speedBrake },
  { id: 'flyBrakeOff', done: (c) => !c.controls.speedBrake },
  { id: 'flyRight', done: (c) => c.r.bank > 30 },
  { id: 'flyLevel', done: (c) => Math.abs(c.r.bank) < 8 },
  { id: 'flyLeft', done: (c) => c.r.bank < -30 },
  { id: 'flyClimb', done: (c) => c.r.pitch > 10 },
  { id: 'flyGear', done: (c) => c.controls.gearDown && c.r.knots < 300 },
  { id: 'flyLand', restart: 'challenge', done: (c) => c.r.onGround },
  { id: 'flyStop', done: (c) => c.r.onGround && c.r.speed < F16.challenge.slowedTo },
  { id: 'flyDone', after: READ },
];

// The first steps follow the start list in sim/engine-start.js, in its order.
const checked = (id, i) => ({ id, done: (c) => c.startup.done[i] });
const onRunway = (r) => r.onGround && Math.abs(r.east) <= halfWidth && r.north >= south && r.north <= north;
const startUp = [
  ...['upMain', 'upTest', 'upRelease', 'upMainOn', 'upEpu', 'upJfs', 'upIdle', 'upSec',
    'upEngine', 'upJfsOut', 'upGauges'].map(checked),
  { id: 'upDisplays', done: (c) => ['mfd', 'ufc', 'hud', 'hmcs'].every((name) => c.startup[name]) },
  { id: 'upCanopy', done: (c) => !c.r.canopyOpen },
  { id: 'upTaxi', done: (c) => c.cleared === 'taxi' || c.cleared === 'takeoff' },
  // Lined up within 20 degrees of north.
  { id: 'upRoll', done: (c) => onRunway(c.r) && Math.abs(((c.r.heading + 180) % 360) - 180) < 20 },
  { id: 'upClear', done: (c) => c.cleared === 'takeoff' },
  { id: 'upGo', done: (c) => !c.r.onGround && c.r.height > 30 },
  { id: 'upGearUp', done: (c) => !c.controls.gearDown },
  { id: 'upDone', after: READ },
];

export const LESSONS = { fly: flying, startUp };

export function createLessons() {
  let steps = null;
  let at = 0;
  let time = 0;
  let announce = false;
  let move = null; // where the jet has to be put for this step, until it has been

  function go(i) {
    at = i;
    time = 0;
    announce = true;
    if (at >= steps.length) steps = null;
    move = steps?.[at].restart ?? null;
  }

  function start(name) {
    steps = LESSONS[name];
    go(0);
  }

  // A crash or restart, including the lesson's own. It never moves the jet again. The start-up
  // lesson begins again, as the jet is cold; a crash after touchdown goes back to the approach.
  function restarted() {
    if (!steps) return;
    if (steps === startUp) at = 0;
    else if (steps[at].id === 'flyStop') at -= 1;
    time = 0;
    announce = true;
  }

  // Call every frame while flying. Returns { say (a line id, once), restart (once) }.
  function update(dt, c) {
    if (!steps) return {};
    const step = steps[at];
    if (move) { // first put the jet there; the line follows on the next frame
      const restart = move;
      move = null;
      return { restart };
    }
    if (announce) {
      announce = false;
      return { say: step.id };
    }
    time += dt;
    if (time >= (step.after ?? PAUSE) && (step.done?.(c) ?? true)) go(at + 1);
    return {};
  }

  return {
    start,
    restarted,
    update,
    stop: () => { steps = null; },
    // The step on show, with its number, or null.
    current: () => (steps ? { id: steps[at].id, number: at + 1, of: steps.length } : null),
  };
}

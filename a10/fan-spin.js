// How fast the A-10's engine fans appear to turn, and when the blades give way to the blur.
// Numbers only (no graphics), in config/a10-model.js `fan`.
//
// A real TF34 fan turns far too fast to draw: 28 alike blades seem to stop or run backwards above
// about 1.3 turns a second at 72 frames a second. So solid blades are only shown while it turns
// slowly (starting and running down); above that a blurred disc takes their place and turns at a
// made-up, readable speed.
import { A10 } from '../config/a10-model.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

export function createFanSpin(cfg = A10.fan) {
  const s = {
    turns: 0,   // apparent turns a second
    rotor: 0,   // angle of the blades and spinner, radians, about +z
    disc: 0,    // angle of the streaks on the blur disc
    blur: 0,    // 0 sharp blades, 1 only the disc
    fine: 0,    // how much the finer streaks show (idle)
    streak: 0,  // how much the broad streaks show
  };
  // spool: engine RPM as a share of idle, 0..1. power: the engine's power, as sim/aero.js gives it.
  function update(spool, power, dt) {
    const target = cfg.idle * clamp(spool) ** cfg.spoolCurve + (cfg.full - cfg.idle) * clamp(power / cfg.fullPower);
    s.turns += (target - s.turns) * Math.min(1, dt / cfg.ease);
    if (target === 0 && s.turns < 0.02) s.turns = 0;
    s.blur = smooth(cfg.solid, cfg.gone, s.turns);
    // Never more than 0.4 of the gap between two blades in one frame, however long the frame.
    const step = Math.min(s.turns * dt, 0.4 / cfg.blades);
    s.rotor = (s.rotor + cfg.turn * step * Math.PI * 2) % (Math.PI * 2);
    s.disc = (s.disc + cfg.turn * Math.min(s.turns * dt, cfg.discStep) * Math.PI * 2) % (Math.PI * 2);
    s.fine = s.blur * (1 - smooth(cfg.idle * 1.05, cfg.fineGone, s.turns));
    s.streak = s.blur * (1 - (1 - cfg.fullStreak) * smooth(cfg.idle, cfg.full, s.turns));
  }
  return { state: s, update };
}

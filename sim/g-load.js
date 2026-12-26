// What G does to the pilot: grey, tunnel, black on a long hard pull, red on a hard push.
// No graphics code.
import { G_LOAD } from '../config/g-load.js';

const B = G_LOAD.blackout, R = G_LOAD.redout;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const share = (value, from, to) => clamp((value - from) / (to - from), 0, 1);

export function createGLoad() {
  let dark = 0, red = 0; // strain
  let out = false;
  const vision = { grey: 0, tunnel: 0, red: 0 }; // each 0..1, what the screen shows

  function reset() {
    dark = red = 0;
    out = false;
    vision.grey = vision.tunnel = vision.red = 0;
  }

  // g: what the flight model feels along the jet's up axis. dt in seconds.
  function step(g, dt) {
    const felt = clamp(g, ...G_LOAD.clamp);
    dark = clamp(dark + (felt > B.above ? felt - B.above : -B.drain) * dt, 0, B.black);
    red = clamp(red + (felt < R.below ? R.below - felt : -R.drain) * dt, 0, R.full);
    if (dark >= B.black) out = true;
    else if (dark <= B.wake) out = false;

    const towards = (name, target) => {
      vision[name] += clamp(target - vision[name], -G_LOAD.fade * dt, G_LOAD.fade * dt);
    };
    towards('grey', out ? 1 : share(dark, B.grey, B.black));
    towards('tunnel', out ? 1 : share(dark, B.tunnel, B.black));
    towards('red', share(red, R.start, R.full));
  }

  return { step, reset, vision, out: () => out, strain: () => dark };
}

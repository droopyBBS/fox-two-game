// Which page each jet's screens show, and the push buttons that change it: the A-10's right MFCD (map
// or targeting pod) and the F-18's left DDI (stores, menu or FLIR). The F-16's screens do not change
// pages. Changing a page never turns the pod off, so a bomb in the air keeps its laser. No graphics code.
import { tgp } from './tgp.js';

const fresh = () => ({ a10: 'tad', f18: 'stores', aa: false });
let now = fresh();

// What each button does. ids are the touch points in config/a10-layout.js and config/f18-layout.js.
const PRESS = {
  // A-10C: TGP brings up the pod page in standby; A-G on that page turns the pod to the ground.
  a10Tad: () => { now.a10 = 'tad'; },
  a10Tgp: () => { now.a10 = 'tgp'; },
  a10Ag: () => { if (now.a10 === 'tgp') tgp.setGround(true); },
  a10Stby: () => { if (now.a10 === 'tgp') tgp.setGround(false); },
  a10Aa: () => { if (now.a10 === 'tgp') tgp.setGround(false); },
  a10Fov: () => { if (now.a10 === 'tgp') tgp.cycleView(); },
  // F/A-18C: the master mode buttons (a second press goes back to navigation), then MENU and FLIR.
  f18Aa: () => { now.aa = !now.aa; tgp.setGround(false); },
  f18Ag: () => {
    now.aa = false;
    tgp.toggle();
    if (tgp.on()) now.f18 = 'stores'; // A/G brings up the stores page by itself
  },
  f18Menu: () => { now.f18 = 'menu'; },                              // PB18
  f18Stores: () => { if (now.f18 === 'menu') now.f18 = 'stores'; },  // PB5
  f18Pb6: () => {                                                    // FLIR on the menu, field of view on the FLIR page
    if (now.f18 === 'menu') now.f18 = 'flir';
    else if (now.f18 === 'flir') tgp.cycleView();
  },
};

export const mfdPages = {
  a10: () => now.a10,
  f18: () => now.f18,
  aaSelected: () => now.aa,
  press(id) { PRESS[id]?.(); },
  reset() { now = fresh(); },
};

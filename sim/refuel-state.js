// What refuelling shares with the rest of the jet: the AIR REFUEL switch (your door), the fuel on
// its way into the tank, and what the three lights by the HUD show. No graphics code.
function create() {
  let open = false, lightKnob = 0, coming = 0, startWith = null, letGo = false;
  return {
    level: 1,                                        // share of the tank, as last filled
    lights: { ready: false, engaged: false, disc: false },
    open: () => open,
    lightKnob: () => lightKnob, // the A-10's RCVR LT knob: touches since the restart (a10/slipway-lights.js)
    // Between the boom and the radio (audio/boom-logic.js):
    info: null,      // what the boom operator sees (sim/refuel-info.js), or null with no tanker out
    breakaways: 0,   // counts up, for his call
    hold: false,     // he is not to plug in
    practice: false, // the Refuelling practice start: you have already checked in
    disconnect() { letGo = true; },
    takeLetGo() { const was = letGo; letGo = false; return was; },
    operate(id) {
      if (id === 'airRefuel') open = !open;
      if (id === 'rcvrLt') lightKnob++;
    },
    // Every restart: door shut. fuel: pounds to start with, or nothing for a full tank.
    reset(fuel = null, capacity = 1) {
      open = false;
      lightKnob = 0;
      coming = 0;
      Object.assign(this, { info: null, breakaways: 0, hold: false, practice: false });
      letGo = false;
      startWith = fuel;
      this.level = fuel === null ? 1 : fuel / capacity;
      this.lights = { ready: false, engaged: false, disc: false };
    },
    give(pounds) { coming += pounds; },
    // The tank's new contents (sim/engine-start.js, every frame).
    fill(fuel, capacity) {
      const now = Math.min(capacity, (startWith ?? fuel) + coming);
      startWith = null;
      coming = 0;
      this.level = now / capacity;
      return now;
    },
  };
}

export const airRefuel = create();

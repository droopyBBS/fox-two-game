// The canopy: open or closed, and the hydraulics that move it. No graphics code.
// It starts open for the ground starts and closed in the air. The lever on the left wall
// works only on the ground, with the start list done and the engine running.
export const CANOPY_SECONDS = 4; // from fully open to latched

export function createCanopy() {
  let open = 0;        // share of the way open, 0..1
  let selected = 0;    // where the lever has been put
  let arrived = false; // it latched shut or reached full open on the last step

  function reset(cold) {
    open = selected = cold ? 1 : 0;
    arrived = false;
  }
  reset(false);

  // Call with every switch used; only the canopy lever matters here.
  function operate(id, startup, onGround) {
    if (id !== 'canopy' || !(onGround && startup.complete() && startup.state.lit)) return;
    selected = 1 - selected;
  }

  function step(dt) {
    const before = open;
    const travel = dt / CANOPY_SECONDS;
    open += Math.max(-travel, Math.min(travel, selected - open));
    arrived = open !== before && open === selected;
  }

  return {
    reset,
    operate,
    step,
    open: () => open,
    selectedOpen: () => selected === 1,
    moving: () => open !== selected,
    arrived: () => arrived,
  };
}

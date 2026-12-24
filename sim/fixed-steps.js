// Fixed physics steps out of uneven frame times: the part of a step a frame leaves over is carried
// to the next, so nothing runs fast. No graphics code.
export function createFixedSteps(step) {
  let over = 0; // seconds not yet stepped
  return {
    reset() { over = 0; },
    run(dt, once) {
      over += dt;
      while (over >= step) { once(); over -= step; }
    },
    // For drawing: how far from the step before to the last one.
    share: () => over / step,
    // A time ago measured from now, as measured from the last step (0 stays 0).
    behind: (lag) => (lag ? Math.max(0, lag - over) : 0),
  };
}

// Which thing the replay's camera follows, and the short fade through black when it changes, so
// the view never swings or jumps in front of your eyes. No graphics code.

// C: { fadeOut, fadeIn } in seconds.
export function createViewSwitch(C) {
  let current = 'me', wanted = 'me';
  let dim = 0; // 0 clear, 1 black
  return {
    pick(id) { wanted = id; },
    step(dt) {
      if (wanted !== current) {
        dim = Math.min(1, dim + dt / C.fadeOut);
        if (dim >= 1 - 1e-9) current = wanted; // the camera moves only while it is black
      } else dim = Math.max(0, dim - dt / C.fadeIn);
    },
    current: () => current,
    wanted: () => wanted,
    dim: () => dim,
    reset() { current = wanted = 'me'; dim = 0; },
  };
}

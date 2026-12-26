// The F-16's threat warning controls (AN/ALR-56M): the prime panel left of the warning scope and the
// aux panel on the left angled panel. Metres and seconds. Layout from memory and simulator manuals.
export const RWR_PANEL = {
  priority: 5,      // threats shown with MODE on PRIORITY
  open: 12,         // and on OPEN
  separate: 5,      // seconds TGT SEP holds the symbols apart
  gap: 40,          // pixels it keeps between two symbols on the 256 pixel scope
  test: 4,          // seconds SYS TEST runs
  launchHz: 4,      // flashes a second of the MISSILE LAUNCH light

  // The prime panel: two rows of three, on the instrument panel. Also the touch points.
  prime: {
    x: [-0.248, -0.222, -0.196], y: [-0.340, -0.364], z: -0.692,
    size: [0.022, 0.019],
    back: -0.715,   // the instrument panel's face behind it
  },
  auxOut: 0.0115,   // how far the aux panel's lit caps stand off its face
};

// Where each prime button sits: [column, row]. `launch` is a light, not a button.
export const PRIME = {
  handoff: [0, 0], launch: [1, 0], mode: [2, 0],
  unknown: [0, 1], test: [1, 1], sep: [2, 1],
};

export function primeSpot(name) {
  const [column, row] = PRIME[name];
  const { x, y, z } = RWR_PANEL.prime;
  return [x[column], y[row], z];
}

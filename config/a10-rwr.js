// The A-10C's radar warning receiver: the ALR-69 scope (game/a10/page-rwr.js and rwr-scope.js). The
// layout is from the DCS A-10C manual; the sizes and rates are estimates. Where the scope is on the
// panel: GAUGES.rwr in a10-layout.js.
export const A10_RWR = {
  max: 16,       // most symbols shown, the worst first (the real scope's OPEN mode)
  inner: 30,     // pixels from the middle of a threat at full strength (the scope is 256 across)
  span: 78,      // further out for one at no strength
  timer: 1,      // the cycle timer line at the end of the right bar: swaps up or down this often a second
  flash: 4,      // half-blinks a second of a launch circle and the ML light
  mlAt: [0.069, -0.335], // the missile launch (ML) light, on the countermeasures strip
};

// The flight model's state layout and small helpers shared by its files. No graphics code.
export const STEP = 1 / 120;
export const G = 9.80665;
export const DEG = 180 / Math.PI;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// State, kept as one flat array so it is easy to copy.
export const N = 0, E = 1, ALT = 2, U = 3, V = 4, W = 5, Q0 = 6, Q1 = 7, Q2 = 8, Q3 = 9,
  P = 10, Q = 11, R = 12, POW = 13;
export const SIZE = 14;

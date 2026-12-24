// Standard atmosphere and airspeed conversions. SI units, valid to about 20 km.
const P0 = 101325;
const A0 = 340.294;

export function atmosphere(altitude) {
  const h = Math.max(-500, altitude);
  let t, p;
  if (h < 11000) {
    t = 288.15 - 0.0065 * h;
    p = P0 * (t / 288.15) ** 5.25588;
  } else {
    t = 216.65;
    p = 22632 * Math.exp(-(h - 11000) / 6341.6);
  }
  return { pressure: p, density: p / (287.053 * t), sound: Math.sqrt(1.4 * 287.053 * t) };
}

// Calibrated airspeed (what the pilot sees) to and from true airspeed, in m/s.
export function calibratedFromTrue(tas, altitude) {
  const air = atmosphere(altitude);
  const mach = tas / air.sound;
  const impact = air.pressure * ((1 + 0.2 * mach * mach) ** 3.5 - 1);
  return A0 * Math.sqrt(5 * ((impact / P0 + 1) ** (2 / 7) - 1));
}

export function trueFromCalibrated(cas, altitude) {
  const air = atmosphere(altitude);
  const impact = P0 * ((1 + 0.2 * (cas / A0) ** 2) ** 3.5 - 1);
  return air.sound * Math.sqrt(5 * ((impact / air.pressure + 1) ** (2 / 7) - 1));
}

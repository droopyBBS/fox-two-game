// Is a missile on its way to you? One that was lured off for good, or has gone by, is not.
// flying: the enemy's missiles (sim/missile.js). me: your { north, east, altitude, vn, ve, vu }.
export function incoming(flying, me) {
  return flying.some((m) => m.target !== null
    && (me.north - m.n) * (m.vn - me.vn) + (me.east - m.e) * (m.ve - me.ve) + (me.altitude - m.u) * (m.vu - me.vu) > 0);
}

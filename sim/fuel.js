// Fuel burn. No graphics code. Flow rates are round estimates of the real jet's; the tank is
// sized for the game, to last 15 minutes at full afterburner (the real one would last about 7).
export const FUEL = {
  capacity: 15000, // pounds
  idle: 1000,      // pounds per hour
  military: 9500,
  afterburner: 60000,
};

// Pounds per hour at an engine power of 0..100 (above 50 is afterburner).
export const fuelFlow = (power) => (power <= 50
  ? FUEL.idle + (FUEL.military - FUEL.idle) * (power / 50)
  : FUEL.military + (FUEL.afterburner - FUEL.military) * ((power - 50) / 50));

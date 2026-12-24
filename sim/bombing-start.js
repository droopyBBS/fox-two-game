// The "Bombing run" start: level at 15,000 ft and about 350 knots, short of the ground targets and
// pointed at them. No graphics code.
import { GBU12 } from '../config/gbu12.js';
import { reset, N } from './flight.js';

export function resetOnBombingRun(aircraft) {
  reset(aircraft, GBU12.start.altitude);
  aircraft.state[N] = GBU12.start.north;
}

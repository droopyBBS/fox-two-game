// The words on the small temporary readout: frame rate, throttle, gear and sound.
import { F16 } from '../config/f16.js';
import { frameFigures } from './frame-meter.js';

export function createReadoutText({ readout, controls, startup, sound }) {
  let frames = 0;
  let since = performance.now();
  let fps = 0;

  // Call every frame. It redraws ten times a second.
  return function update(now, r, gearTravelling) {
    frames += 1;
    if (now - since < 100) return;
    fps = Math.round((frames * 1000) / (now - since));
    frames = 0;
    since = now;
    const message = r.message || (startup.state.hot && startup.state.lit ? 'HOT START' : '');
    readout.draw({
      fps,
      timing: frameFigures(),
      throttle: Math.round(controls.state.throttle * 100),
      afterburner: controls.state.throttle > F16.controls.afterburnerAt,
      status: r.onGround && controls.state.parked ? 'PARK BRAKE'
        : r.onGround && controls.state.wheelBrake ? 'BRAKES'
          : gearTravelling ? 'GEAR MOVING'
            : r.gear === 1 ? (r.speedBrake ? 'BRK  GEAR DN' : 'GEAR DN')
              : r.speedBrake ? 'SPD BRK OPEN' : '',
      // A message takes the place of the sound line.
      note: message || (sound.isOn() ? 'SOUND ON' : 'PULL TRIGGER: SOUND'),
      alert: !!message,
    });
  };
}

// Puts the tanker (world/tanker.js) in the world, moves its boom and lights its director lamps.
import { createTanker } from './tanker.js';
import { timeOfDay } from './daylight.js';
import { TANKER_LIGHTS as L } from '../config/tanker-lights.js';

export function createTankerView(world) {
  let model = null; // built the first time it is wanted
  return {
    // pose: { north, east, altitude, heading, bank } or null to hide it. boom: its angles and extension.
    // director: { vertical, foreAft } or null for dark. signals: { close, breakaway } for the lights.
    // seconds: what the lights blink by; the replay gives its own moment.
    show(pose, boom, director, signals = {}, seconds = performance.now() / 1000) {
      if (!model) {
        if (!pose) return;
        model = createTanker();
        world.add(model.group);
      }
      model.group.visible = !!pose;
      if (!pose) return;
      model.group.position.set(pose.east, pose.altitude, -pose.north);
      model.group.rotation.set(0, -pose.heading, -pose.bank, 'YXZ');
      model.setBoom(boom.elevation, boom.azimuth, boom.extend);
      const flash = !!signals.breakaway && seconds % (2 * L.breakaway.director) < L.breakaway.director;
      if (signals.breakaway) model.setDirector(0, 0, false, flash);
      else model.setDirector(director?.vertical ?? 0, director?.foreAft ?? 0, !!director);
      model.setLights(seconds, signals);
    },
  };
}

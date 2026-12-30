// The crash replay's part for an ejection (crash-flight.js add()): records you, in the jet and in
// the seat, draws you once out of it, and if the ejection killed you gives the replay its ending:
// the camera follows you, and the empty jet is something else to look at.
import * as THREE from 'three';
import { CRASH } from './config/crash.js';
import { createSeatLog } from './sim/replay-seat.js';
import { createReplayEjectionView } from './world/replay-ejection.js';
import { seatSounds } from './sim/replay-sound-sources.js';

// seat: () => what the seat is doing now (ejection-flight.js), or null while you are in the jet.
export function createReplayEjection(world, plane, timeline, seat) {
  const layer = new THREE.Group(); // shown only in a replay
  layer.visible = false;
  world.add(layer);
  const log = createSeatLog(timeline);
  const view = createReplayEjectionView(layer, plane);
  let last = [0, 0, 0, 1, 0, 0, 0];

  return {
    step(aircraft) { log.write(seat(), aircraft); },
    // Null unless the recording ends with you killed in the seat.
    ending(from, to) {
      if (log.died() === null) return null;
      const camera = CRASH.views.pilot;
      // Far back while you are still the jet, closing in once the handle is pulled.
      const near = { distance: CRASH.replay.distance, height: CRASH.replay.height, until: log.pulled(), seconds: camera.closeIn };
      const sample = (t) => (last = log.pose(t) ?? last);
      return { you: { id: 'me', label: 'Me', from, to, sample, camera: { ...camera, from: near } }, hit: log.hit() };
    },
    // t: the recording's time. held: seconds the replay has stood at its end.
    show(t, held) {
      layer.visible = true;
      view.draw(log, t, held);
    },
    sounds: (from, to) => seatSounds(log, to),
    prepare() { if (log.pulled() !== null) view.prepare(); },
    reset() {
      log.reset();
      view.reset();
      layer.visible = false;
    },
  };
}

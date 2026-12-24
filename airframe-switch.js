// Picking the jet on the Loadout page: puts the chosen jet's numbers in (sim/airframe.js), shows its
// cockpit and its model in the hangar, and restarts the flight, because mass and wings cannot
// change in the middle of one. The cockpits are built the first time they are needed.
import * as THREE from 'three';
import { createCockpit } from './cockpit/cockpit.js';
import { createF18Cockpit } from './f18/cockpit.js';
import { createA10Cockpit } from './a10/cockpit.js';
import { createSu27Cockpit } from './su27/cockpit.js';
import { F16 } from './config/f16.js';
import { selectAirframe, otherAirframe, airframe, airframeName, screenLayout } from './sim/airframe.js';

const BUILD = { f16: createCockpit, f18: createF18Cockpit, a10: createA10Cockpit, su27: createSu27Cockpit };

// A group that holds whichever cockpit is picked. Its userData is that cockpit's, so the rest of
// the game treats it as the cockpit.
export { airframeName };

export function createCockpitHost() {
  const host = new THREE.Group();
  const made = {};
  host.show = (id) => {
    made[id] ??= BUILD[id]();
    if (!made[id].parent) host.add(made[id]);
    for (const [other, cockpit] of Object.entries(made)) cockpit.visible = other === id;
    host.userData = made[id].userData;
  };
  host.show(airframe());
  return host;
}

// screens: { radar, readout }, the live meshes the F-16 puts on its centre screen. Another jet can
// put them on its own displays (`radarScreen`, `readoutStrip` in its layout).
export function createAirframeSwitch({ host, loadout, flight, screens }) {
  const home = {};
  for (const [name, mesh] of Object.entries(screens)) home[name] = { p: mesh.position.clone(), r: mesh.rotation.clone(), s: mesh.scale.clone() };
  function place(id) {
    const layout = screenLayout(id) ?? {};
    const spots = { radar: layout.radarScreen, readout: layout.readoutStrip };
    for (const [name, mesh] of Object.entries(screens)) {
      const spot = spots[name];
      if (spot) {
        mesh.position.set(...spot.position);
        mesh.rotation.set(...spot.rotation);
        mesh.scale.set(spot.scale[0], spot.scale[1], 1);
      } else {
        mesh.position.copy(home[name].p);
        mesh.rotation.copy(home[name].r);
        mesh.scale.copy(home[name].s);
      }
    }
  }
  function choose(id = otherAirframe()) {
    if (id === airframe()) return;
    selectAirframe(id);
    place(id);
    host.show(id);
    loadout.setJet(id);
    // A jet that cannot use a carrier does not repeat that start.
    const cannot = (!F16.carrier && ['carrier', 'trap'].includes(flight.started())) || (!F16.bombs && flight.started() === 'bombing');
    flight.restart(cannot ? 'runway' : undefined);
  }
  return { choose, name: airframeName };
}

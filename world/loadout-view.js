// The loadout view: you stand on the floor of your hangar, 5 m in front of the jet with its
// nose towards you. The jet drawn is a copy of the outside model of the picked jet (F-16,
// F-18 or A-10, `setJet`), so the flight is not touched.
// While it is on, the jet group is turned level to face the hangar and the world is slid to put
// you at the spot; the next frame's placing (flight-loop.js) puts both back.
import * as THREE from 'three';
import { LOADOUT } from '../config/loadout.js';
import { PARKING } from '../config/airfield.js';
import { buildJet } from './traffic.js';
import { createExteriorGear } from '../cockpit/exterior-gear.js';
import { buildF18Jet } from '../f18/jet.js';
import { createF18Gear } from '../f18/gear.js';
import { buildA10Jet } from '../a10/jet.js';
import { createA10Gear } from '../a10/gear.js';
import { buildSu27Jet } from '../su27/jet.js';
import { createSu27Gear } from '../su27/gear.js';
import { airframe } from '../sim/airframe.js';
import { loadout } from '../sim/loadout.js';
import { createJetStores } from './jet-stores.js';

const MODELS = { f16: [() => buildJet({ tipMissiles: false, pod: true }), createExteriorGear], f18: [buildF18Jet, createF18Gear], a10: [buildA10Jet, createA10Gear], su27: [buildSu27Jet, createSu27Gear] };

export function createLoadoutView({ jet, plane, world }) {
  // The outside model has the pilot's eye at its origin, nose towards -z. Turn it to face west
  // (out of the hangar), standing on its wheels. Each jet is built the first time it is shown.
  const stands = {};
  function stand(id) {
    if (stands[id]) return stands[id];
    const [buildModel, buildGear] = MODELS[id];
    const model = buildModel();
    const gear = buildGear(); // down: it stands on its wheels
    gear.update(1);
    model.add(gear.group);
    const box = new THREE.Box3().setFromObject(model);
    const stores = createJetStores(id); // what is picked on the loadout page
    model.add(stores.group);
    const group = new THREE.Group();
    group.add(model);
    model.position.y = -box.min.y;
    group.rotation.y = Math.PI / 2;
    const back = LOADOUT.back[id] ?? 0;
    group.position.set(PARKING.east - back, 0, -PARKING.north);
    group.visible = false;
    world.add(group);
    return (stands[id] = { group, noseZ: box.min.z - back, stores });
  }

  // You: west of the nose, looking east at it.
  const eye = new THREE.Vector3();
  const facing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 + THREE.MathUtils.degToRad(LOADOUT.turn));
  let planeWas = true;
  let on = false;
  let showing = airframe();

  // Picking a jet restarts the flight, which shows the plane again: it stays hidden while the page is
  // open, and is shown when the page closes.
  function setJet(id) {
    showing = id;
    planeWas = true;
  }

  // Call every frame, after the jet is placed, with whether the loadout page is open.
  function show(open) {
    if (open !== on) {
      on = open;
      if (open) planeWas = plane.visible;
      plane.visible = open ? false : planeWas; // no cockpit round you
    }
    for (const [id, other] of Object.entries(stands)) other.group.visible = on && id === showing;
    if (!open) return;
    plane.visible = false; // a restart from this page shows the cockpit again: keep it away
    const { group, noseZ, stores } = stand(showing);
    group.visible = true;
    stores.update((station) => loadout.fitted(station, showing), (station) => loadout.slots(station, showing, true));
    eye.set(PARKING.east + noseZ - LOADOUT.distance, LOADOUT.eyeHeight, -PARKING.north);
    jet.quaternion.copy(facing);
    world.position.copy(eye).negate();
  }

  return { show, setJet };
}

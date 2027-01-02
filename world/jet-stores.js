// The missiles hanging on a jet, drawn from the loadout: a pylon and the missile on every wing
// station (the wingtip rail is part of the jet's own model). Shares the jet's outside axes: the
// pilot's eye at the origin, nose to -z, lowered like the rest of the outside.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { MISSILES } from '../config/missile.js';
import { STATIONS, TWIN, STORE_HANG, STORE_AHEAD } from '../config/loadout.js';
import { loadout } from '../sim/loadout.js';
import { buildHarmLauncher } from './harm-launcher.js';
import { buildMissile } from './missile-model.js';
import { buildBomb } from './bomb-model.js';

const PYLON = new THREE.MeshLambertMaterial({ color: 0x8e959a });
const RAIL = new THREE.MeshLambertMaterial({ color: 0x5b6166 });
const ADAPTER = new THREE.MeshLambertMaterial({ color: 0x4a5056 });
const KINDS = ['aim9', 'aim120', 'gbu12', 'r73', 'r27r', 'r27et', 'harm'];

// id: 'f16', 'f18' or 'a10'.
export function createJetStores(id) {
  const group = new THREE.Group();
  group.position.y = -COCKPIT.railDrop;
  const stations = STATIONS[id].map((s) => {
    const holder = new THREE.Group();
    holder.position.set(...s.at);
    const missiles = {}; // kind -> [the missile, and for a twin adapter a second one]
    for (const kind of KINDS) {
      if (!s.kinds.includes(kind)) continue;
      missiles[kind] = [0, 1].map((k) => {
        const m = kind === 'gbu12' ? buildBomb() : buildMissile(kind);
        m.visible = false;
        holder.add(m);
        return m;
      });
    }
    // A twin adapter: a flat beam across under the rail with a missile hung from each end.
    let adapter = null;
    if (s.twin) {
      adapter = new THREE.Mesh(new THREE.BoxGeometry(TWIN.spread * 2 + 0.1, 0.06, 1.6), ADAPTER);
      adapter.position.y = -0.01; // touches the rail above, and the missiles hang from it
      adapter.visible = false;
      holder.add(adapter);
    }
    let rail = null, launcher = null;
    if (s.mount === 'wing') { // a swept pylon from the wing down to a launch rail
      const top = Math.max(0.127, ...s.kinds.filter((k) => MISSILES[k]).map((k) => MISSILES[k].width)) / 2; // a bomb-only station too
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 1.5), PYLON);
      pylon.position.set(0, top + 0.17, 0.05);
      rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 2.4), RAIL);
      rail.position.set(0, top + 0.03, 0);
      holder.add(pylon, rail);
    }
    if (s.kinds.includes('harm')) { // its own launcher takes the plain rail's place
      launcher = buildHarmLauncher();
      launcher.visible = false;
      holder.add(launcher);
    }
    group.add(holder);
    return { ...s, missiles, adapter, rail, launcher };
  });

  // store(station id) gives 'aim9', 'aim120' or null. slots(station id) says which missile places are
  // filled: [true] or, with a twin adapter, [true, false]. gone: { '-1': true } for a wing that came off.
  function update(store, slots, gone = {}) {
    for (const s of stations) {
      const have = gone[s.side] && !s.body ? null : store(s.id);
      const filled = have ? slots(s.id) : [];
      const twin = filled.length > 1;
      if (s.adapter) s.adapter.visible = twin;
      if (s.launcher) { // it stays on the pylon once the missile has gone
        s.launcher.visible = !(gone[s.side] && !s.body) && loadout.fitted(s.id, id) === 'harm';
        s.rail.visible = !s.launcher.visible;
      }
      for (const [kind, list] of Object.entries(s.missiles)) {
        list.forEach((mesh, k) => {
          mesh.visible = kind === have && !!filled[k];
          mesh.position.set(twin ? (k ? 1 : -1) * TWIN.spread : 0, (twin ? -TWIN.drop : 0) - (STORE_HANG[kind] ?? 0), -(STORE_AHEAD[kind] ?? 0));
        });
      }
    }
  }
  return { group, update };
}

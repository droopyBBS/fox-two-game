// The enemy area's jets, drawn with the Su-27's own outside model (game/su27/), its parts welded
// into as few meshes as will do. Built once; every copy shares the shapes. Your own Su-27 is a
// separate build and is not touched.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SU27 } from '../config/su27-model.js';
import { COCKPIT } from '../config/cockpit.js';
import { WRECK } from '../config/wreck.js';
import { buildSu27Jet } from '../su27/jet.js';
import { createSu27Gear } from '../su27/gear.js';

let shapes = null; // { paint, glass: [meshes] }, built on first use
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

function weld() {
  const jet = buildSu27Jet();
  jet.updateMatrixWorld(true);
  const solid = [], glass = [];
  jet.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const see = mesh.material.transparent;
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(mesh.matrixWorld);
    if (see) glass.push(Object.assign(new THREE.Mesh(g, mesh.material), { renderOrder: mesh.renderOrder }));
    else solid.push(g);
  });
  return { paint: mergeGeometries(solid), glass };
}

// Where the two nozzles are, [forward, right, down] from the centre of gravity, for the flames.
export const SU27_NOZZLES = [-1, 1].map((side) => [
  SU27.cg[2] - (SU27.engine.nozzle.z + SU27.engine.nozzle.length), side * SU27.engine.x, SU27.cg[1] - (SU27.engine.nozzle.y - COCKPIT.railDrop),
]);

// One jet turning about its centre of gravity. gear(t): 0 wheels up, 1 down.
export function buildEnemyJet() {
  shapes ??= weld();
  const model = new THREE.Group();
  const gear = createSu27Gear();
  gear.group.userData.nearOnly = true;
  model.add(new THREE.Mesh(shapes.paint, material), ...shapes.glass.map((m) => m.clone()), gear.group);
  model.position.set(-SU27.cg[0], -SU27.cg[1], -SU27.cg[2]);
  let shown = -1;
  const setGear = (t) => { if (t !== shown) gear.update(shown = t); };
  setGear(1);
  return { model, gear: setGear };
}

// The burnt jet, as it tumbles down (world/wreck-view.js): no glass, no wheels.
export function buildEnemyWreck() {
  shapes ??= weld();
  const burnt = material.clone();
  burnt.color.set(WRECK.charred);
  const model = new THREE.Mesh(shapes.paint, burnt);
  model.position.set(-SU27.cg[0], -SU27.cg[1], -SU27.cg[2]);
  return model;
}

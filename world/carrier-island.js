// The carrier's island: the tower on the starboard side of the flight deck, and the deck gear beside it.
// Seen from a jet on the catapult, 30 to 150 m away, or from outside up to a couple of kilometres. Looks
// only: the crash shape is CARRIER.island in config/carrier.js, and the main body stays inside it (masts,
// rails and the Pri-Fly overhang may stick out a little).
//
// Four meshes, each one draw call: plating (with the plating picture, baked shade in the vertex colours),
// window glass, fittings with cut-out edges (doors, vents, rails, lattice, radar faces, the hull number),
// and soft fittings (soot and rust runs that fade out).
// Parts: carrier-island-body.js (tiers and fittings), -masts.js, -gear.js; pictures in -textures.js and
// -decals.js; the triangle collector in -soup.js.
import * as THREE from 'three';
import { CARRIER } from '../config/carrier.js';
import { Soup } from './carrier-island-soup.js';
import { wallTexture, glassTexture } from './carrier-island-textures.js';
import { decalTexture } from './carrier-island-decals.js';
import { buildBody } from './carrier-island-body.js';
import { buildMasts } from './carrier-island-masts.js';
import { buildClutter } from './carrier-island-clutter.js';
import { buildRelief } from './carrier-island-relief.js';
import { buildGear } from './carrier-island-gear.js';

export function createIsland() {
  const wall = new Soup(), glass = new Soup(), decal = new Soup(), soft = new Soup();
  buildBody(wall, glass, decal, soft);
  buildMasts(wall, decal, soft);
  buildRelief(wall, decal);
  buildClutter(wall);
  buildGear(wall, glass, decal);

  const atlas = decalTexture();
  // Fittings sit a few centimetres off the wall; the polygon offset keeps them from flickering at a distance.
  const fittings = { map: atlas, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const group = new THREE.Group();
  const meshes = [
    new THREE.Mesh(wall.geometry(), new THREE.MeshLambertMaterial({ map: wallTexture(), vertexColors: true, side: THREE.DoubleSide })),
    new THREE.Mesh(glass.geometry(), new THREE.MeshLambertMaterial({ map: glassTexture(), vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    new THREE.Mesh(decal.geometry(), new THREE.MeshLambertMaterial({ ...fittings, alphaTest: 0.45 })),
    new THREE.Mesh(soft.geometry(), new THREE.MeshLambertMaterial({ ...fittings, transparent: true, depthWrite: false, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })),
  ];
  meshes[3].renderOrder = 2; // after the solid parts
  group.add(...meshes);
  group.name = 'island';
  group.position.y = CARRIER.deckHeight;
  return group;
}

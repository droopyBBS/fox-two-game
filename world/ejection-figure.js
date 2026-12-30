// You outside the jet: the seat, your body and legs, the rocket flame and the parachute, posed for
// the moment of the ejection. Used live (ejection-view.js) and in the crash replay (replay-ejection.js).
// Coordinates are the pilot's, with the eye at the origin.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids } from '../cockpit/parts.js';
import { buildSeat } from '../cockpit/seat.js';
import { buildSu27Seat } from '../su27/seat.js';
import { airframe } from '../sim/airframe.js';
import { createPilotBody } from '../cockpit/pilot-body.js';
import { createParachute } from './parachute.js';

// The seat with you in it, built from the cockpit's own parts (the Su-27's is its own K-36).
function createChair(id) {
  const solids = createSolids({ shade: true });
  const down = new THREE.Matrix4().makeTranslation(0, -COCKPIT.chairDrop, 0);
  const lowered = { add: (g, c, p, r) => solids.add(g, c, p, r, down) };
  const lean = THREE.MathUtils.degToRad(COCKPIT.seatLeanDeg);
  if (id === 'su27') buildSu27Seat(lowered, lean);
  else buildSeat(lowered, { add() {} }, lean);
  return solids.mesh();
}

export function createFigure() {
  const rig = new THREE.Group(); // you, your seat and the flame
  const chair = new THREE.Group(); // holds the picked jet's seat, built the first time it is needed
  const seats = {};
  const legs = createPilotBody();
  legs.position.y = -COCKPIT.pilotDrop;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.2, 12, 1, true), new THREE.MeshBasicMaterial({
    color: 0xffa030, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  }));
  flame.position.set(0, -2.5 - COCKPIT.pilotDrop, 0.25);
  flame.rotation.x = Math.PI; // point downwards
  rig.add(chair, legs, flame);
  const chute = createParachute();

  return {
    rig,
    chute: chute.group,
    fit() {
      const id = airframe() === 'su27' ? 'su27' : 'f16';
      if (!seats[id]) chair.add(seats[id] = createChair(id));
      for (const [other, mesh] of Object.entries(seats)) mesh.visible = other === id;
    },
    // e: { phase, since, chute }. time: for the sway of legs and parachute. flicker: 0 to 1.
    pose(e, time, flicker) {
      const fired = e.phase !== 'canopy';
      const boost = e.phase === 'rocket';
      rig.visible = fired && e.phase !== 'water';
      flame.visible = boost;
      flame.scale.set(1, 0.7 + flicker * 0.6, 1);

      // Under the open chute the empty seat drops away, leaving you hanging. Killed with no chute,
      // it is still under you.
      const stuck = e.phase === 'killed' && e.chute < 0.5;
      const falling = e.phase === 'chute' ? Math.max(0, e.since - 1.2) : boost || e.phase === 'coast' || !fired || stuck ? 0 : 9;
      chair.visible = falling < 1.5;
      chair.position.set(0, -5 * falling * falling, 1.5 * falling);
      chair.rotation.x = falling * 1.5;

      // Once the seat has dropped away your legs swing down and dangle.
      const hang = e.phase === 'chute' ? Math.min(1, Math.max(0, (e.since - 1) / 1.2)) : ['landed', 'killed', 'water'].includes(e.phase) && !stuck ? 1 : 0;
      legs.userData.legs.pose(0, hang * hang * (3 - 2 * hang), time);

      const collapse = e.phase === 'water' ? 1 : e.phase === 'landed' || e.phase === 'killed' ? Math.min(1, e.since / 2.5) : 0;
      chute.set(e.chute, collapse, time);
    },
  };
}

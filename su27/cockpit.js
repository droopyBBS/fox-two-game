// The player's Su-27: its outside and its inside, in one group with the pilot's eye at the origin,
// forward -Z, right +X. The userData has the same keys as the F-16's (cockpit/cockpit.js), so
// updateCockpit there drives this one unchanged. Nothing drawn here is another jet's except the
// pilot and the checklist card on his leg. layout-notes.md says what the drawing is based on.
import * as THREE from 'three';
import { COCKPIT } from '../config/cockpit.js';
import { createSolids, createDecals } from '../cockpit/parts.js';
import { createPilot } from '../cockpit/pilot.js';
import { createChecklistCard } from '../cockpit/checklist-card.js';
import { createSu27Exterior } from './exterior.js';
import { createSu27Windscreen, createSu27Hood } from './canopy.js';
import { createSu27Gear } from './gear.js';
import { createSu27Exhaust } from './nozzles.js';
import { buildSu27Interior, buildSu27Rails } from './interior.js';
import { buildSu27Mirrors } from './mirrors.js';
import { buildSu27Seat } from './seat.js';
import { buildSu27Panel } from './front-panel.js';
import { buildSu27Glareshield } from './glareshield-panels.js';
import { buildSu27Consoles } from './consoles.js';
import { createSu27Atlas } from './atlas.js';
import { buildSu27HudFrame, createSu27HudTint } from './hud-frame.js';
import { createSu27Stick, createSu27Throttle, createSu27GearLever, createSu27CanopyLever } from './controls.js';
import { createSu27Switches } from './switches.js';
import { createSu27Glass } from './glass.js';

export function createSu27Cockpit() {
  const cockpit = new THREE.Group();

  // The outside (part 1's). Each wing is its own mesh, so it can come off.
  const exterior = createSu27Exterior();
  const windscreen = createSu27Windscreen(exterior.shell);
  const { fixed, wings, surfaces: moving } = exterior.finish();
  const hood = createSu27Hood();
  const wheels = createSu27Gear();
  const exhaust = createSu27Exhaust();

  // The inside.
  const inside = createSolids({ shade: true });
  const decals = createDecals(); // every painted face, on one picture
  const lowered = (by) => {
    const matrix = new THREE.Matrix4().makeTranslation(0, -by, 0);
    return { add: (g, color, position, rotation) => inside.add(g, color, position, rotation, matrix) };
  };
  buildSu27Interior(inside);
  buildSu27Rails(lowered(COCKPIT.railDrop));
  buildSu27Seat(lowered(COCKPIT.chairDrop), THREE.MathUtils.degToRad(COCKPIT.seatLeanDeg));
  buildSu27Mirrors(inside, decals, COCKPIT.railDrop);
  buildSu27Panel(inside, decals);
  buildSu27Glareshield(inside, decals);
  const sides = createSu27Atlas(); // the consoles' and side walls' picture
  buildSu27Consoles(inside, sides);
  buildSu27HudFrame(inside);
  cockpit.add(inside.mesh(), decals.mesh(), sides.mesh(), createSu27HudTint(), fixed, wings.left, wings.right, windscreen, moving.group, hood.group);

  const { stickPivot, stickGrip } = createSu27Stick();
  const { lever, throttleGrip, housing } = createSu27Throttle();
  const gearLever = createSu27GearLever();
  const canopyLever = createSu27CanopyLever();
  const switches = createSu27Switches();
  const glass = createSu27Glass(); // dials, lamps and the display (main.js: userData.glass and fuel)
  cockpit.add(stickPivot, lever, housing, gearLever.group, canopyLever.group, switches.group, glass.group,
    wheels.group, exhaust.nozzle.group, exhaust.flame.group);

  const pilot = createPilot(stickPivot, lever);
  pilot.group.position.y = -COCKPIT.pilotDrop;
  cockpit.add(pilot.group);
  const checklist = createChecklistCard();
  pilot.group.add(checklist.group);

  // Take a main wheel away with a torn-off gear or a wing that came off (wingL or wingR 1).
  const surfaces = {
    group: moving.group,
    update(state, stick) {
      moving.update(state, stick);
      wheels.mains.forEach((leg, i) => {
        if (state?.gearOff || state?.[i ? 'wingR' : 'wingL'] === 1) leg.visible = false;
      });
    },
  };

  cockpit.userData = {
    outer: fixed, wings, surfaces, brakes: moving.brakes, stickPivot, stickGrip, lever, throttleGrip, pilot, gearLever, wheels,
    flame: exhaust.flame, nozzle: exhaust.nozzle, screens: {}, switches: glass.switches(switches), checklist, fuel: glass, hood, canopyLever, glass,
  };
  return cockpit;
}

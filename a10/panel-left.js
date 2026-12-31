// The front panel's left side under the display: the gear and flap column, the armament HUD control
// panel (AHCP) and the standby instruments beside it. Every switch here is scenery except the gear
// handle (controls.js) and the HUD knob (switches.js).
import { block, cylinder } from '../cockpit/parts.js';
import { PANEL, GAUGES, CLOCK, UHF } from '../config/a10-layout.js';
import { COCKPIT } from '../config/cockpit.js';
import { INK } from './panel-kit.js';
import { housing, knob, toggle, slab, BEZEL, BLACK, BUTTON, CASE, YELLOW, RED } from './panel-shapes.js';

// The AHCP's switches: [x, y, label, big lever]. IFFCC (bottom right) is the working HUD knob.
const AHCP = [
  [-0.258, -0.508, 'MASTER ARM', true], [-0.217, -0.508, 'GUN/PAC', true],
  [-0.258, -0.544, 'LASER', true], [-0.217, -0.544, 'TGP', true],
  [-0.258, -0.576, 'ALT SCE'], [-0.228, -0.576, 'HUD MODE'], [-0.208, -0.576, ''],
  [-0.261, -0.604, 'CICU'], [-0.233, -0.604, 'JTRS'],
];

export function paintLeft(c) {
  c.panel(-0.322, -0.572, 0.08, 0.182);
  c.panel(-0.238, -0.548, 0.084, 0.136);
  c.panel(-0.245, -0.644, 0.07, 0.046);

  // Gear and flaps.
  c.fill(-0.345, -0.491, 0.03, 0.017, '#08090a');
  c.text('RADIO CALL', -0.345, -0.487, 0.0038);
  c.text('80618', -0.345, -0.495, 0.0062);
  c.text('LIGHTS LAND', -0.301, -0.492, 0.004);
  c.text('ANTI-SKID', -0.346, -0.511, 0.0038);
  c.stripes(-0.287, -0.55, 0.02, 0.028);
  c.fill(-0.287, -0.55, 0.014, 0.014, '#15161a');
  c.text('DOWNLOCK', -0.291, -0.541, 0.0034);
  c.fill(-0.31, -0.577, 0.014, 0.076, '#050506'); // the gear handle's slot
  c.text('LG DOWN', -0.3, -0.627, 0.0042);
  c.dial(-0.343, -0.566, 0.017, { ticks: [90, 180, 30], labels: [[90, '0'], [135, '20'], [180, '30']], title: 'FLAPS', size: 0.3 });
  c.fill(-0.349, -0.566, 0.015, 0.0016, INK); // the needle at flaps up
  c.frame(-0.343, -0.607, 0.022, 0.012);
  c.text('TEMS', -0.343, -0.604, 0.0036);
  c.text('DATA', -0.343, -0.61, 0.0036);
  c.text('EMER BRAKE', -0.325, -0.655, 0.0044);

  // Armament HUD control panel.
  for (const [x, y, label, big] of AHCP) if (label) c.text(label, x, y + (big ? 0.0155 : 0.0115), 0.0044);
  for (const [x, y, label] of [[-0.258, -0.508, 'SAFE'], [-0.217, -0.508, 'SAFE'], [-0.258, -0.544, 'SAFE'], [-0.217, -0.544, 'OFF']]) c.text(label, x, y - 0.012, 0.0034);
  for (const [x, label] of [[-0.261, 'OFF'], [-0.233, 'OFF'], [-0.2, 'IFFCC']]) c.text(label, x, -0.6145, 0.0034);
  c.text('TEST', -0.204, -0.589, 0.0032);
  c.text('HARS FAST ERECT', -0.245, -0.63, 0.0042);

  // Standby attitude, UHF repeater, clock; the AoA dial's face is painted by dials.js.
  const [ux, uy, uh] = UHF;
  c.fill(ux, uy, uh * 2, uh * 2, '#1c1e21');
  c.fill(ux, uy + 0.004, 0.04, 0.014, '#050806');
  c.text('251.000', ux, uy + 0.004, 0.0095, '#c9d4c0');
  c.text('UHF', ux, uy - 0.0115, 0.0046);
  const [kx, ky, kr] = CLOCK;
  c.dial(kx, ky, kr, { ticks: [0, 354, 6] });
  c.text('10:56', kx, ky + 0.002, 0.0085);
  c.text('06', kx, ky - 0.009, 0.0065);
}

export function leftHardware(solids) {
  for (const [x, y, label, big] of AHCP) toggle(solids, x, y, { paddle: !!big, z: PANEL });
  // Guard bars either side of the master arm and gun levers.
  for (const x of [-0.274, -0.2375]) solids.add(block(0.0025, 0.02, 0.009), BEZEL, [x, -0.508, PANEL + 0.0045]);

  for (const g of [GAUGES.standby, GAUGES.aoa, CLOCK]) housing(solids, g);
  const [ux, uy, uh] = UHF;
  for (const s of [-1, 1]) {
    solids.add(block(uh * 2, 0.012, 0.006), CASE, [ux, uy + s * (uh - 0.006), PANEL + 0.003]);
    solids.add(block(0.005, uh * 2 - 0.024, 0.006), CASE, [ux + s * (uh - 0.0025), uy, PANEL + 0.003]);
  }
  knob(solids, GAUGES.standby[0] + 0.022, GAUGES.standby[1] - 0.022, 0.0055, BEZEL, PANEL + 0.006, 0.012);
  for (const s of [-1, 1]) knob(solids, CLOCK[0] + s * 0.022, CLOCK[1] - 0.023, 0.0035, BEZEL, PANEL + 0.006, 0.008);

  // The gear column: the handle's plate, the raised housing of the three wheel lights (controls.js),
  // the landing light and anti-skid switches, downlock override, TEMS button.
  const at = COCKPIT.gear.plate;
  solids.add(block(0.022, 0.08, 0.006), BEZEL, [at.x, at.y, at.z - 0.004]);
  solids.add(block(0.018, 0.022, 0.008), CASE, [at.x, at.y + 0.064, PANEL + 0.004]);
  solids.add(block(0.05, 0.018, 0.008), CASE, [at.x, at.y + 0.047, PANEL + 0.004]);
  toggle(solids, -0.301, -0.502);
  toggle(solids, -0.346, -0.527);
  knob(solids, -0.287, -0.552, 0.0055, RED, PANEL, 0.012);
  solids.add(cylinder(0.0075, 0.0075, 0.004, 10), YELLOW, [-0.287, -0.552, PANEL + 0.002], [Math.PI / 2, 0, 0]);
  knob(solids, -0.343, -0.628, 0.0065, BLACK, PANEL, 0.008);
  knob(solids, -0.245, -0.65, 0.006, BUTTON, PANEL, 0.008); // HARS fast erect
  slab(solids, [[-0.362, -0.664], [-0.282, -0.664], [-0.282, -0.67], [-0.362, -0.67]], PANEL, 0.012, BEZEL);
}

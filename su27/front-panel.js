// The Su-27S instrument panel: the turquoise plates with their instruments, the lower centre block
// between the knees, and the frames of the flat instruments (their moving parts are in
// indicators.js). The dark panels above it, round the HUD, are glareshield-panels.js.
import { PANEL, GAUGES, FUEL_TAPE, MECH, HYDRAULIC, SLATS, LAMPS, SPO, HDD } from '../config/su27-layout.js';
import { block, rounded } from '../cockpit/parts.js';
import { sheet, TEAL, TEAL_DARK, BLACK, DIAL, INK, RED, ORANGE } from './panel-kit.js';
import { paintDials } from './dials.js';
import { buildSu27PanelDetail } from './panel-detail.js';

const BODY = 0x6a9094, EDGE = 0x55767a;

export function buildSu27Panel(solids, decals) {
  buildSu27PanelDetail(solids, decals);
  // The panel's body: the wide upper part, and three legs with room for the knees between them.
  solids.add(block(0.66, 0.158, 0.03), BODY, [0, -0.424, PANEL - 0.016]);
  solids.add(block(0.15, 0.076, 0.03), BODY, [-0.254, -0.54, PANEL - 0.016]);
  solids.add(block(0.23, 0.076, 0.03), BODY, [0, -0.54, PANEL - 0.016]);
  solids.add(block(0.15, 0.076, 0.03), BODY, [0.254, -0.54, PANEL - 0.016]);
  solids.add(block(0.09, 0.05, 0.03), EDGE, [0, -0.6, PANEL - 0.014]);
  // The side piece that carries the gear handle.
  solids.add(rounded(0.052, 0.13, 0.03, 0.006), EDGE, [-0.352, -0.525, PANEL - 0.004]);

  // The upper face.
  sheet(decals, { left: -0.33, right: 0.33, top: -0.346, bottom: -0.502 }, [0, -0.424, PANEL], [0, 0, 0], (c) => {
    c.fill(0, -0.424, 0.66, 0.156, TEAL_DARK);
    // Separate plates, with the white outline round the flight instruments.
    for (const [x, w] of [[-0.264, 0.082], [-0.181, 0.082], [0.019, 0.085], [0.111, 0.09]]) c.panel(x, -0.424, w, 0.155);
    c.panel(-0.081, -0.424, 0.114, 0.155);
    c.panel(0.215, -0.424, 0.114, 0.155);
    c.panel(0.29, -0.424, 0.076, 0.155);
    c.frame(-0.031, -0.388, 0.2, 0.083, INK, 0.0012);
    paintDials(c);
    flat(c);
    // Lamps between the instruments, as in the photos.
    for (const [x, y] of [[0.152, -0.355], [0.176, -0.355], [-0.215, -0.497], [-0.128, -0.436], [-0.034, -0.497]]) c.lamp(x, y, 0.018, 0.009);
    // Small square push lamps under the airspeed and tach, as on the real panel.
    for (const x of [-0.262, -0.158, 0.09, 0.118]) c.lamp(x, -0.496, 0.022, 0.009);
    c.plate('АРК-РСБН', -0.02, -0.433, 0.0042);
    c.plate('СЛИВ ТОПЛИВА', 0.175, -0.498, 0.004);
  });

  // The lower faces: left (gear and flaps), centre (between the knees), right.
  sheet(decals, { left: -0.329, right: -0.179, top: -0.502, bottom: -0.578 }, [-0.254, -0.54, PANEL], [0, 0, 0], (c) => {
    c.panel(-0.254, -0.54, 0.148, 0.074);
    paintDials(c);
    flat(c);
    c.plate('ЧАСЫ', -0.218, -0.571, 0.004);
  });
  sheet(decals, { left: -0.115, right: 0.115, top: -0.502, bottom: -0.578 }, [0, -0.54, PANEL], [0, 0, 0], (c) => {
    c.panel(0, -0.54, 0.228, 0.074);
    paintDials(c);
    flat(c);
    c.plate('ВИЗУАЛ КОРРЕКЦ', -0.066, -0.566, 0.0042);
    c.plate('ТРИММЕР РН', 0.0, -0.566, 0.0042);
    for (const x of [-0.066, 0]) { c.disc(x, -0.55, 0.0055, '#202426'); c.disc(x, -0.55, 0.0028, '#d8d2a8'); }
  });
  sheet(decals, { left: 0.179, right: 0.329, top: -0.502, bottom: -0.578 }, [0.254, -0.54, PANEL], [0, 0, 0], (c) => {
    c.panel(0.254, -0.54, 0.148, 0.074);
    paintDials(c);
    c.plate('КАБИНА / ВОЗДУХ', 0.232, -0.572, 0.0038);
  });
}

// The faces behind the moving flat instruments, and the radar warning receiver.
function flat(c) {
  const box = ({ at: [x, y], size: [w, h] }, colour = DIAL) => {
    c.fill(x, y, w + 0.008, h + 0.008, '#202426');
    c.fill(x, y, w, h, colour);
  };
  box(FUEL_TAPE);
  c.text('ТОПЛИВО', FUEL_TAPE.at[0], FUEL_TAPE.at[1] + FUEL_TAPE.size[1] / 2 - 0.006, 0.0062);
  c.text('×1000 кг', FUEL_TAPE.at[0], FUEL_TAPE.at[1] - FUEL_TAPE.size[1] / 2 + 0.005, 0.0048);
  box(MECH);
  box(HYDRAULIC);
  c.plate('ТОРМОЗ  ВОЗДУХ  ГИДРО', HYDRAULIC.at[0], HYDRAULIC.at[1] + 0.025, 0.004);
  box(SLATS);
  c.plate('НОСКИ', SLATS.at[0], SLATS.at[1] + 0.032, 0.0038);
  box({ at: LAMPS.at, size: [0.064, 0.076] }, BLACK);
  box(SPO);
  const [x, y] = SPO.at;
  c.text('СПО-15', x, y + 0.027, 0.0055, ORANGE);
  for (let i = 0; i < 14; i++) { // the ring of direction lamps, all dark
    const a = Math.PI * 2 * i / 14;
    c.disc(x + Math.sin(a) * 0.02, y - 0.004 + Math.cos(a) * 0.02, 0.0026, '#3c3418');
  }
  c.disc(x, y - 0.004, 0.011, RED);
  c.line([[x, y + 0.012], [x + 0.004, y - 0.004], [x + 0.012, y - 0.01], [x, y - 0.008], [x - 0.012, y - 0.01], [x - 0.004, y - 0.004], [x, y + 0.012]], INK, 0.0012);
  for (let i = 0; i < 6; i++) c.fill(x - 0.0175 + i * 0.007, y - 0.028, 0.005, 0.003, '#3c3418');

  // The head-down display's surround.
  const [hx, hy] = HDD.at;
  c.fill(hx, hy - 0.052, 0.12, 0.014, TEAL_DARK);
  c.fill(GAUGES.hsi[0] + 0.001, GAUGES.hsi[1] + 0.0505, 0.052, 0.008, BLACK);
}

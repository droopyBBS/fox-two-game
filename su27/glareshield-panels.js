// The black units above the main panel: the weapons panel top left (its ГЛАВ ВКЛ switch is in
// switches.js), the HUD's control box, the lamp strip with the aeroplane on it, the cathode-ray display's
// case top right, and the coaming that runs forward to the windscreen.
import { PANEL, WEAPONS, STRIP, HUD_BOX, HDD, HDD_RANGE } from '../config/su27-layout.js';
import { block, cylinder, rounded } from '../cockpit/parts.js';
import { rod } from './rod.js';
import { sheet, BLACK, INK, RED } from './panel-kit.js';

const CASE = 0x141618, DEEP = 0x0d0e0f, METAL = 0x8b9294;

export function buildSu27Glareshield(solids, decals) {
  // The weapons panel, on a slope under the left of the coaming.
  const [wx, wy] = WEAPONS.at, [ww, wh] = WEAPONS.size;
  solids.add(rounded(ww + 0.008, wh + 0.008, 0.04, 0.006), CASE, [wx, wy, PANEL - 0.004]);
  sheet(decals, { left: wx - ww / 2, right: wx + ww / 2, top: wy + wh / 2, bottom: wy - wh / 2 }, [wx, wy, PANEL + 0.0165], [0, 0, 0], (c) => {
    c.fill(wx, wy, ww, wh, BLACK);
    c.line([[wx - 0.085, wy + 0.01], [wx - 0.02, wy + 0.01], [wx - 0.02, wy + 0.035], [wx + 0.08, wy + 0.035]], INK, 0.0007);
    c.line([[wx - 0.02, wy + 0.01], [wx + 0.085, wy + 0.01]], INK, 0.0007);
    c.text('БЛОКИ', wx - 0.055, wy + 0.038, 0.0065);
    c.text('СЕРИЯ', wx - 0.03, wy + 0.024, 0.006);
    c.disc(wx - 0.024, wy + 0.002, 0.009, '#050505');
    c.line([[wx - 0.024, wy + 0.002], [wx - 0.031, wy - 0.003]], INK, 0.0016);
    c.text('НЕУПР ПУСК', wx + 0.02, wy + 0.027, 0.0046);
    c.fill(wx + 0.02, wy + 0.009, 0.018, 0.018, RED);
    c.text('АВАР СБРОС', wx + 0.066, wy - 0.001, 0.0046);
    c.fill(wx + 0.066, wy - 0.022, 0.018, 0.018, RED);
    // ГЛАВ ВКЛ, the master switch, under its striped plate.
    for (let i = 0; i < 6; i++) c.line([[wx - 0.089 + i * 0.006, wy - 0.02], [wx - 0.081 + i * 0.006, wy - 0.01]], INK, 0.0022);
    c.text('ГЛАВ ВКЛ', wx - 0.07, wy - 0.004, 0.0052);
    for (const [name, x] of [['ПР', -0.07], ['АВТ', -0.045], ['ВОЗДУХ', -0.02], ['ТОРМ', 0.018], ['ВЗРЫВ', 0.042]]) {
      c.disc(wx + x, wy - 0.031, 0.0055, '#5e666a');
      c.disc(wx + x, wy - 0.029, 0.003, '#c9cdd0');
      c.text(name, wx + x, wy - 0.0405, 0.0038);
    }
  });

  // The strip with the aeroplane: its stores picture above, lamps (indicators.js) below.
  const [sx, sy] = STRIP.at, [sw, sh] = STRIP.size;
  solids.add(rounded(sw + 0.008, sh + 0.006, 0.035, 0.005), CASE, [sx, sy, PANEL - 0.006]);
  sheet(decals, { left: sx - sw / 2, right: sx + sw / 2, top: sy + sh / 2, bottom: sy - sh / 2 }, [sx, sy, PANEL + 0.0125], [0, 0, 0], (c) => {
    c.fill(sx, sy, sw, sh, BLACK);
    const y = sy + 0.011;
    c.line([[sx - 0.075, y - 0.002], [sx - 0.022, y], [sx - 0.008, y + 0.006], [sx + 0.008, y + 0.006], [sx + 0.022, y], [sx + 0.075, y - 0.002]], INK, 0.0012);
    for (const x of [-0.075, -0.042, 0.042, 0.075]) c.line([[sx + x, y - 0.003], [sx + x, y + 0.006]], INK, 0.0012);
  });

  // The HUD's control box, under its glass: brightness knob, test button, day and night.
  const [hx, hy] = HUD_BOX.at, [hw, hh] = HUD_BOX.size, z = HUD_BOX.z;
  solids.add(rounded(hw, hh, 0.06, 0.008), CASE, [hx, hy, z - 0.022]);
  sheet(decals, { left: hx - hw / 2 + 0.004, right: hx + hw / 2 - 0.004, top: hy + hh / 2 - 0.003, bottom: hy - hh / 2 + 0.003 }, [hx, hy, z + 0.0085], [0, 0, 0], (c) => {
    c.fill(hx, hy, hw, hh, BLACK);
    c.text('ЯРК', hx - 0.038, hy + 0.015, 0.0058);
    c.text('ТЕСТ', hx, hy + 0.015, 0.0058);
    c.text('СЕТКА', hx + 0.04, hy + 0.015, 0.0058);
    c.disc(hx, hy - 0.004, 0.0045, '#b9bec0');
    c.text('ДЕНЬ · НОЧЬ', hx + 0.026, hy - 0.016, 0.005);
  });
  solids.add(cylinder(0.009, 0.01, 0.012, 16), METAL, [hx + 0.04, hy - 0.002, z + 0.012], [Math.PI / 2, 0, 0]);
  solids.add(block(0.022, 0.006, 0.008), DEEP, [hx + 0.04, hy - 0.002, z + 0.018], [0, 0, 0.5]);

  // The head-down display's case, hanging out in front of the panel.
  const [dx, dy] = HDD.at, [bw, bh] = HDD.bezel, [vw, vh] = HDD.screen;
  const rim = (w, h, x, y) => solids.add(rounded(w, h, 0.05, 0.004), CASE, [x, y, PANEL + 0.003]);
  rim(bw, (bh - vh) / 2, dx, dy + (bh + vh) / 4);
  rim(bw, (bh - vh) / 2, dx, dy - (bh + vh) / 4);
  rim((bw - vw) / 2, vh, dx - (bw + vw) / 4, dy);
  rim((bw - vw) / 2, vh, dx + (bw + vw) / 4, dy);
  sheet(decals, { left: dx - 0.05, right: dx + 0.05, top: dy - 0.044, bottom: dy - 0.058 }, [dx, dy - 0.051, PANEL + 0.0285], [0, 0, 0], (c) => {
    c.fill(dx, dy - 0.051, 0.1, 0.014, BLACK);
    c.text('ЯРК', dx - 0.016, dy - 0.051, 0.0062);
  });
  // The radar range buttons on its left side.
  for (const [y, mark] of [[HDD_RANGE.up, '▲'], [HDD_RANGE.down, '▼']]) {
    solids.add(rounded(0.02, 0.024, 0.04, 0.003), CASE, [HDD_RANGE.x, y, PANEL + 0.01]);
    sheet(decals, { left: HDD_RANGE.x - 0.008, right: HDD_RANGE.x + 0.008, top: y + 0.009, bottom: y - 0.009 }, [HDD_RANGE.x, y, PANEL + 0.0305], [0, 0, 0], (c) => {
      c.fill(HDD_RANGE.x, y, 0.016, 0.018, '#c9cdd0');
      c.text(mark, HDD_RANGE.x, y, 0.011, '#111');
    });
  }
  // МЕТКА / ТАКТ mode plate on top of it.
  solids.add(rounded(0.082, 0.022, 0.03, 0.004), CASE, [dx, dy + bh / 2 + 0.012, PANEL - 0.004]);
  sheet(decals, { left: dx - 0.036, right: dx + 0.036, top: dy + bh / 2 + 0.021, bottom: dy + bh / 2 + 0.003 }, [dx, dy + bh / 2 + 0.012, PANEL + 0.0115], [0, 0, 0], (c) => {
    const y = dy + bh / 2 + 0.012;
    c.fill(dx, y, 0.072, 0.018, BLACK);
    for (const [name, x, up] of [['МЕТКА', -0.018, 1], ['ТРАССА', -0.018, -1], ['ТАКТ.', 0.019, 1], ['ДУБЛ.', 0.019, -1]]) c.text(name, dx + x, y + up * 0.0042, 0.0052);
  });
  for (const s of [-1, 1]) solids.add(cylinder(0.003, 0.004, 0.014, 8), METAL, [dx + s * 0.052, dy + bh / 2 + 0.012, PANEL + 0.008], [1.1, 0, 0]);

  // The coaming: black, from over the panel forward to the windscreen's foot, clear of the HUD.
  solids.add(block(0.2, 0.012, 0.5), DEEP, [0, -0.36, PANEL - 0.3], [-0.14, 0, 0]);
  for (const s of [-1, 1]) {
    solids.add(block(0.27, 0.012, 0.42), DEEP, [s * 0.232, -0.357, PANEL - 0.25], [-0.21, 0, -s * 0.14]);
    solids.add(rounded(0.05, 0.02, 0.05, 0.008), DEEP, [s * 0.345, -0.352, PANEL - 0.02]);
  }
  solids.add(block(0.72, 0.21, 0.02), DEEP, [0, -0.45, PANEL - 0.05]); // behind the panel
  // The lip of the coaming over the left instruments, with its rounded edge.
  rod(solids, [-0.335, -0.345, PANEL - 0.01], [-0.31, -0.25, PANEL - 0.02], 0.006, CASE);
  rod(solids, [-0.31, -0.25, PANEL - 0.02], [-0.115, -0.243, PANEL - 0.03], 0.006, CASE);
  // The white fuel placard and the red emergency gear handle.
  sheet(decals, { left: 0.323, right: 0.368, top: -0.245, bottom: -0.325 }, [0.3455, -0.285, PANEL + 0.012], [0, -0.3, 0], (c) => {
    c.fill(0.3455, -0.285, 0.045, 0.08, '#dddbd0');
    ['1,4  5600 кг', '3  4540 кг', '1,5  1500', '5  900', '0,6  600'].forEach((row, i) => c.text(row, 0.3455, -0.258 - i * 0.0135, 0.0058, '#222'));
  });
  sheet(decals, { left: -0.335, right: -0.283, top: -0.334, bottom: -0.348 }, [-0.309, -0.341, PANEL + 0.014], [0, 0, 0], (c) => {
    c.fill(-0.309, -0.341, 0.052, 0.014, RED);
    c.text('АВ.ШАССИ', -0.309, -0.341, 0.0075, '#fff');
  });
}

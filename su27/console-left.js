// The left console's top, front to back: the autopilot keys, the throttles' quadrant with its
// markings, the flight control panel, fuel, weapon selection and the radio set.
import { sheet, INK, TEAL_DARK, BLACK, RED, ORANGE } from './panel-kit.js';
import { toggle, knob, guard } from './hardware.js';
import { TOP } from '../config/su27-layout.js';
import { block, cylinder } from '../cockpit/parts.js';

const L = -0.452, R = -0.262, X = (L + R) / 2;

export function buildLeftConsole(solids, atlas, keys, front, back) {
  sheet(atlas, { left: L, right: R, top: front, bottom: back }, [X, TOP + 0.001, (front + back) / 2], [-Math.PI / 2, 0, -Math.PI / 2], (c) => {
    c.fill(X, (front + back) / 2, R - L, back - front, TEAL_DARK);
    const p = (z0, z1, title, colour) => c.panel(X, (z0 + z1) / 2, R - L - 0.006, z1 - z0 - 0.003, title, colour);
    p(-0.6, -0.43, 'САУ', '#6a8f93');
    c.raised(X, -0.512, 0.17, 0.1, '#33484c');
    c.plate('КНЮППЕЛЬ · ПРИВЕД', X, -0.443, 0.0055);

    // The throttle quadrant: a plain plate with the lever positions beside the slots.
    p(-0.43, -0.133, null, '#80a2a2');
    c.fill(-0.431, -0.3, 0.028, 0.26, BLACK);
    for (const [t, z] of [['ФОРСАЖ', -0.4], ['МАКС', -0.34], ['МАЛЫЙ ГАЗ', -0.24], ['СТОП', -0.19]]) {
      c.text(t, -0.431, z, 0.0062, INK, 0.026);
      c.fill(-0.431, z + 0.011, 0.02, 0.0012, INK);
    }
    for (let i = 0; i < 4; i++) c.lamp(-0.282, -0.4 + i * 0.026, 0.026, 0.018, '#7a3618', 'ОТКЛ', '#f4e4d0');
    c.plate('ЗАПУСК В ВОЗДУХЕ', -0.352, -0.145, 0.0052);
    c.plate('ТОРМ. ЩИТОК', -0.285, -0.25, 0.0048);

    p(-0.133, -0.03, 'СДУ');
    c.plate('ДЕМПФ КУРС', -0.29, -0.05, 0.0054);
    c.plate('КРЕН', -0.343, -0.05, 0.0054);
    for (const x of [-0.3, -0.34]) c.disc(x, -0.075, 0.011, '#3a5356');
    for (const [t, z] of [['АВТ', -0.105], ['ПОЛЕТ', -0.09], ['ПОСАД', -0.075]]) c.text(t, -0.41, z, 0.0065);

    p(-0.03, 0.075, 'ТОПЛИВО');
    c.plate('ПОДКАЧ. НАСОСЫ', -0.357, 0.055, 0.0055);
    c.plate('ПЕРЕКРЫТ. КРАНЫ', -0.357, -0.002, 0.0052);
    c.line([[-0.425, 0.022], [-0.29, 0.022]], INK, 0.0009);
    p(0.075, 0.19, 'СУО · КАНАЛ', '#6a8f93');
    for (const x of [-0.42, -0.357, -0.294]) {
      c.fill(x, 0.108, 0.038, 0.019, BLACK);
      c.text(x < -0.4 ? '12' : x < -0.33 ? '03' : '88', x, 0.108, 0.012, '#63f08a');
    }
    for (const [t, x] of [['КАНАЛ', -0.42], ['УКВ · КВ', -0.357], ['АРК', -0.294]]) c.text(t, x, 0.18, 0.0065);
    p(0.19, back, 'СПУ · СВЯЗЬ');
    for (const [t, x] of [['ГРОМКОСТЬ', -0.41], ['РАДИО', -0.357], ['АВАР', -0.3]]) c.text(t, x, 0.285, 0.0065, INK, 0.048);
    c.wear(X, -0.2, R - L, 0.3, 0.8);
  }, 2100, true);

  const auto = ['ВЗЛЕТ', 'МАРШР', 'ВОЗВР', 'ПОСАД', 'НАВИГ', 'АВТОМ', 'ЗК РУЧН', 'СБРОС'];
  auto.forEach((n, i) => keys.key(-0.417 + (i % 4) * 0.04, -0.537 + Math.floor(i / 4) * 0.04, 0.031, 0.027, n));
  for (let i = 0; i < 4; i++) toggle(solids, -0.415 + i * 0.038, -0.468, 0xe2d9a8);
  // The red parking brake lever on the inner edge, and a guarded switch by the quadrant.
  solids.add(cylinder(0.006, 0.006, 0.08, 10), 0xaeb3b7, [R + 0.014, TOP + 0.04, -0.47], [0.5, 0, 0]);
  solids.add(cylinder(0.011, 0.011, 0.04, 12), 0xc0281e, [R + 0.014, TOP + 0.082, -0.447], [0.5, 0, 0]);
  for (const z of [-0.22, -0.185]) toggle(solids, -0.283, z, 0xdfe3e4);
  guard(solids, -0.415, -0.155);
  for (let i = 0; i < 5; i++) toggle(solids, -0.417 + i * 0.03, 0.038);
  for (let i = 0; i < 4; i++) toggle(solids, -0.408 + i * 0.034, 0.012, 0xdfe3e4);
  for (const [x, t] of [[-0.42, 1], [-0.357, -0.6], [-0.294, 2.4]]) knob(solids, x, 0.15, 0.013, t);
  for (const [x, t] of [[-0.41, -1.1], [-0.357, 0.5], [-0.3, 1.9]]) knob(solids, x, 0.248, 0.0125, t);
  // The orange-brown hand guard beside the quadrant.
  solids.add(block(0.01, 0.012, 0.15), 0x9a4a20, [R - 0.004, TOP + 0.045, -0.24]);
  for (const z of [-0.31, -0.17]) solids.add(block(0.008, 0.045, 0.01), 0x9a4a20, [R - 0.004, TOP + 0.022, z]);
}

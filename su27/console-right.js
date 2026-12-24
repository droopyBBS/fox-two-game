// The right console's top, front to back: the target keys, the engine start panel, lamp test and
// pumps, the energy panel, the systems power row, navigation, radio and lighting.
import { sheet, INK, TEAL, TEAL_DARK, BLACK, RED } from './panel-kit.js';
import { toggle, knob, guard, FLAT } from './hardware.js';
import { TOP } from '../config/su27-layout.js';

const L = 0.262, R = 0.452, X = (L + R) / 2;

export function buildRightConsole(solids, atlas, keys, front, back) {
  sheet(atlas, { left: L, right: R, top: front, bottom: back }, [X, TOP + 0.001, (front + back) / 2], [-Math.PI / 2, 0, -Math.PI / 2], (c) => {
    c.fill(X, (front + back) / 2, R - L, back - front, TEAL_DARK);
    const p = (z0, z1, title, colour) => c.panel(X, (z0 + z1) / 2, R - L - 0.006, z1 - z0 - 0.003, title, colour);
    p(-0.6, -0.428);
    c.raised(0.322, -0.513, 0.1, 0.15, '#4f777f');
    c.plate('ЦЕЛИ', 0.303, -0.581, 0.0065);
    c.plate('ИСТРЕБИТЕЛИ', 0.352, -0.452, 0.0058);
    for (const [name, z] of [['ОБОГРЕВ ПВД', -0.556], ['КВИТАНЦИЯ', -0.508], ['ВЕДОМ · ВЕДУЩ', -0.462]]) c.plate(name, 0.41, z, 0.0055);

    p(-0.428, -0.33, 'ЗАПУСК ДВИГАТЕЛЕЙ');
    c.plate('ПРОКР · ЗАПУСК', 0.318, -0.343, 0.0052);
    c.plate('ЛЕВ', 0.362, -0.36, 0.0058);
    c.plate('ПРАВ', 0.406, -0.36, 0.0058);
    p(-0.33, -0.245);
    c.plate('НАСОСЫ', 0.33, -0.262, 0.0056);
    c.plate('ПРОВЕРКА ЛАМП', 0.403, -0.262, 0.0052, INK);
    c.line([[0.362, -0.32], [0.362, -0.252]], INK, 0.0008);
    p(-0.245, -0.135, 'ЭНЕРГЕТИКА', '#80a2a2');
    c.plate('АККУМУЛЯТОР', 0.335, -0.215, 0.0055);
    c.plate('ГЕНЕРАТОР', 0.41, -0.215, 0.0055);
    for (const [t, x] of [['1', 0.315], ['2', 0.355], ['ЛЕВ', 0.395], ['ПРАВ', 0.425]]) {
      c.disc(x, -0.19, 0.011, '#3a5356');
      c.text(t, x, -0.163, 0.0075);
    }
    p(-0.135, -0.045, 'П И Т А Н И Е');
    for (const [t, x] of [['СИСТЕМЫ', 0.325], ['ОПС', 0.385], ['СРО', 0.425]]) { c.disc(x, -0.085, 0.011, '#3a5356'); c.text(t, x, -0.059, 0.007); }

    p(-0.045, 0.108, 'НАВИГАЦИЯ', '#6a8f93');
    c.fill(0.425, -0.01, 0.036, 0.022, BLACK);
    c.text('038', 0.425, -0.01, 0.013, '#63f08a');
    c.fill(0.425, 0.02, 0.036, 0.018, BLACK);
    c.text('МК', 0.425, 0.02, 0.008, '#e8c34a');
    c.plate('РЕЖИМ РАБОТЫ', 0.322, 0.094, 0.0052);
    p(0.108, 0.21, 'СВЯЗЬ · РСБН');
    for (const x of [0.3, 0.357, 0.414]) {
      c.fill(x, 0.14, 0.036, 0.018, BLACK);
      c.text(x < 0.32 ? '07' : x < 0.4 ? '124.0' : '12', x, 0.14, 0.01, '#63f08a', 0.033);
    }
    for (const [t, x] of [['КАНАЛЫ', 0.3], ['ГРОМК', 0.357], ['АНТ', 0.414]]) c.text(t, x, 0.202, 0.0065);
    p(0.21, back, 'ОСВЕЩЕНИЕ');
    for (const [t, x] of [['ПРИБОРЫ', 0.31], ['ЩИТКИ', 0.357], ['ЗАЛИВ.', 0.404]]) {
      c.line([[x - 0.015, 0.27], [x - 0.011, 0.252], [x, 0.245], [x + 0.011, 0.252], [x + 0.015, 0.27]], INK, 0.0011);
      c.text(t, x, 0.287, 0.0062);
    }
    c.wear(X, 0.12, R - L, 0.2, 0.6);
  }, 2100, true);

  // Numbered target keys with their yellow-rimmed ВВОД and СБРОС.
  keys.key(0.298, -0.567, 0.021, 0.015, 'ВВОД', 0xd8b21a);
  keys.key(0.325, -0.567, 0.021, 0.015, 'СБРОС', 0xd8b21a);
  for (let i = 0; i < 5; i++) {
    const z = -0.543 + i * 0.019;
    keys.key(0.288, z, 0.017, 0.015, 5 - i);
    keys.key(0.311, z, 0.017, 0.015, 10 - i);
    if (i < 4) keys.key(0.345, z, 0.02, 0.015, i < 3 ? 3 - i + 1 : 1);
  }
  knob(solids, 0.412, -0.538, 0.01, 0.7);
  knob(solids, 0.412, -0.49, 0.01, -0.8);
  toggle(solids, 0.397, -0.444, 0xe2d9a8);
  toggle(solids, 0.427, -0.444, 0xe2d9a8);
  guard(solids, 0.435, -0.385);
  // Navigation keys.
  const names = ['НАВИГ', 'ПОС', 'ВСТР', 'ИЗМ', 'УД 4', 'ЗНАК', 'ВОЗВР', 'РМ', 'УПР 5', '9', '0', 'НТ', 'РМ 3', '8', 'СБРОС', 'АРК'];
  names.forEach((n, i) => keys.key(0.288 + (i % 4) * 0.028, -0.015 + Math.floor(i / 4) * 0.026, 0.021, 0.018, n));
  for (const [x, z, t] of [[0.3, 0.178, 0.5], [0.357, 0.178, -1.2], [0.414, 0.178, 2.2]]) knob(solids, x, z, 0.012, t);
  toggle(solids, 0.328, 0.165, 0xdfe3e4, -0.4);
  toggle(solids, 0.386, 0.165, 0xdfe3e4);
  for (const [x, t] of [[0.31, 0.9], [0.357, -0.4], [0.404, 1.6]]) knob(solids, x, 0.265, 0.011, t);
}

// What is on each panel of the Hornet's RIGHT console (layout-notes.md, "Right console"). See
// console-panels-left.js for the item kinds. The armrest takes the aft part (console-numbers.js).
export const RIGHT_PANELS = [
  { title: 'SENSOR', titleAt: 'none', box: [0.215, 0.29, -0.57, -0.43], items: [
    { k: 'ks', x: 0.235, z: -0.495, label: 'RADAR' }, { k: 'ks', x: 0.268, z: -0.495, label: 'INS' },
    { k: 't', x: 0.235, z: -0.45, label: 'FLIR' }, { k: 't', x: 0.268, z: -0.45, label: 'LASER' },
  ] },
  { title: 'ELEC', titleAt: 'aft', box: [0.295, 0.41, -0.57, -0.43], items: [
    { k: 't', x: 0.315, z: -0.49, label: ['L GEN', 'NORM'] },
    { k: 't', x: 0.352, z: -0.49, live: 'battery', label: ['BATT', 'OFF-ON'] },
    { k: 't', x: 0.39, z: -0.49, label: ['R GEN', 'NORM'] },
    { k: 'x', x: 0.352, z: -0.545, r: 0.015, label: 'BATT', face: 'volts' },  // under the angled panel: picture only
  ] },
  { title: 'ECS', box: [0.215, 0.41, -0.42, -0.3], items: [
    { k: 'ks', x: 0.24, z: -0.37, label: ['BLEED', 'AIR'] }, { k: 't', x: 0.278, z: -0.37, label: ['ANTI', 'ICE'] },
    { k: 't', x: 0.312, z: -0.37, label: ['PITOT', 'HEAT'] }, { k: 'ks', x: 0.348, z: -0.37, label: ['CABIN', 'PRESS'] },
    { k: 'ks', x: 0.384, z: -0.37, label: ['CABIN', 'TEMP'] },
  ] },
  { title: 'INTERIOR LIGHTS', box: [0.215, 0.41, -0.28, -0.12], items: [
    { k: 'ks', x: 0.24, z: -0.235, label: 'CONS' }, { k: 'ks', x: 0.275, z: -0.235, label: 'INST' },
    { k: 'ks', x: 0.31, z: -0.235, label: 'FLOOD' }, { k: 'ks', x: 0.345, z: -0.235, label: 'CHART' },
    { k: 't', x: 0.24, z: -0.17, label: ['LT', 'TEST'] }, { k: 't', x: 0.275, z: -0.17, label: ['MODE', 'NVG-DAY'] },
    { k: 'ks', x: 0.32, z: -0.17, label: ['WARN', 'CAUT'] },
  ] },
];

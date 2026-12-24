// What is on each panel of the Hornet's LEFT console (layout-notes.md, "Left console"). Order within
// a console and the small labels are estimates (the notes say about 55% sure); which side of the
// jet each control is on is certain. Positions are build coordinates (before the seat drop).
//   k: t toggle, ks small knob, kb big knob, b button, bb big red button, ring (live button housing),
//      d dial (ring and face), x dial face only, l lamp.
//   live: the control is drawn by console-switches.js, so only its base is drawn here.
// Everything forward of z -0.5 lies under the angled panel (the F-16's ramp), so it is barely seen.
const col = (x, labels, z0, dz) => labels.map((label, i) => ({ k: 'ks', x, z: z0 + i * dz, label }));

export const LEFT_PANELS = [
  { title: 'EXT LIGHTS', titleAt: 'aft', box: [-0.43, -0.34, -0.57, -0.43], items: [
    { k: 't', x: -0.412, z: -0.49, label: 'MSTR' }, { k: 'ks', x: -0.392, z: -0.49, label: 'POS' },
    { k: 'ks', x: -0.372, z: -0.49, label: 'FORM' }, { k: 't', x: -0.352, z: -0.49, label: 'STRB' },
  ] },
  { title: 'APU  ENG CRANK', titleAt: 'aft', box: [-0.335, -0.265, -0.57, -0.43], items: [
    { k: 't', x: -0.318, z: -0.5, live: 'apu', label: ['APU', 'ON-OFF'] },
    { k: 't', x: -0.283, z: -0.5, live: 'engCrank', label: ['CRANK', 'L-OFF-R'] },
  ] },
  { title: 'FIRE  EXT PWR', titleAt: 'aft', box: [-0.26, -0.214, -0.57, -0.43], items: [
    { k: 't', x: -0.248, z: -0.495, label: ['FIRE', 'TEST'] }, { k: 't', x: -0.226, z: -0.495, label: ['EXT', 'PWR'] },
  ] },
  { title: 'FCS', box: [-0.285, -0.215, -0.42, -0.3], items: [
    { k: 'kb', x: -0.268, z: -0.36, label: ['RUD', 'TRIM'] },
    { k: 'ring', x: -0.232, z: -0.36, live: 'fcsReset', label: ['FCS', 'RESET'] },
  ] },
  { title: 'VOLUME', box: [-0.285, -0.215, -0.28, -0.14], items: [
    ...col(-0.268, ['WPN', 'RWR', 'TCN', 'ILS'], -0.262, 0.036),
    ...col(-0.232, ['MIDS', 'AUX', 'AUX', 'AUX'], -0.262, 0.036),
  ] },
  { title: 'COMM 1', box: [-0.425, -0.322, -0.115, -0.01], items: [
    { k: 'kb', x: -0.398, z: -0.07, label: 'CHAN' }, { k: 'ks', x: -0.362, z: -0.07, label: 'FUNC' },
    { k: 'ks', x: -0.34, z: -0.07, label: 'VOL' }, { k: 'b', x: -0.38, z: -0.03, label: 'LOAD' },
  ] },
  { title: 'COMM 2', box: [-0.314, -0.215, -0.115, -0.01], items: [
    { k: 'kb', x: -0.288, z: -0.07, label: 'CHAN' }, { k: 'ks', x: -0.252, z: -0.07, label: 'FUNC' },
    { k: 'ks', x: -0.23, z: -0.07, label: 'VOL' }, { k: 'b', x: -0.27, z: -0.03, label: 'LOAD' },
  ] },
  { title: 'ICS', box: [-0.425, -0.322, 0.0, 0.1], items: [
    { k: 'ks', x: -0.4, z: 0.045, label: 'VOL' }, { k: 'ks', x: -0.368, z: 0.045, label: 'MODE' },
    { k: 't', x: -0.338, z: 0.045, label: 'MIC' },
  ] },
  { title: 'OBOGS', box: [-0.43, -0.33, 0.11, 0.2], items: [
    { k: 't', x: -0.41, z: 0.15, label: ['ON', 'OFF'] }, { k: 'd', x: -0.368, z: 0.152, r: 0.016, label: 'FLOW', face: 'flow' },
  ] },
];

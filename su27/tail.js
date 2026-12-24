// The Su-27's tail: two upright fins with rudders on the booms outside the engines, a ventral fin
// under each boom, the all-moving tailplanes, and the big speed brake on top of the spine.
import { foil, smooth } from '../cockpit/exterior-shapes.js';
import { hinged, fit } from '../cockpit/control-surfaces.js';
import { SU27 } from '../config/su27-model.js';
import { ring, skin, star } from './shapes.js';

const P = SU27.paint;

function fins(solids, movers) {
  const F = SU27.fin;
  for (const [side, k] of [[-1, 'L'], [1, 'R']]) {
    const x = side * F.x;
    const fin = foil(F.stations.map(([y, lead, trail, thick]) => ({ at: [x, y], lead, trail, thick })), 'x');
    const [from, to] = F.rudder;
    for (const face of [1, -1]) {
      solids.add(fin.patch(0, 1, 0, F.hinge, face), P.top);
      solids.add(fin.patch(0, from, F.hinge, 1, face), P.top);
      solids.add(fin.patch(to, 0.93, F.hinge, 1, face), P.top);
      solids.add(fin.patch(0.93, 1, F.hinge, 1, face), P.dielectric); // the dark tip
      solids.add(fin.patch(0.93, 1, 0, F.hinge, face).translate(face * 0.003, 0, 0), P.dielectric);
    }
    solids.add(fin.web([1, 0], [1, 0.99]), P.dielectric);
    const a = fin.point(from, F.hinge, 0), b = fin.point(to, F.hinge, 0);
    const axis = [0, 1, 2].map((i) => a[i] - b[i]); // points down: a positive angle swings the back to the left
    const parts = [1, -1].map((f) => [fin.patch(from + 0.006, to - 0.006, F.hinge + 0.006, 1, f), P.top]);
    fit(solids, movers, `rudder${k}`, hinged(parts, a, axis));
    for (const face of [-1, 1]) star(solids, 0.42, [x + face * 0.085, 0.55, 11.7], [0, 0, -face * Math.PI / 2]);
    const v = F.ventral;
    const under = foil([{ at: [x + side * 0.22, v.y], lead: v.z[0], trail: v.z[1], thick: 0.07 },
      { at: [x + side * 0.42, v.y - v.drop], lead: v.z[0] + 0.8, trail: v.z[1], thick: 0.02 }], 'x');
    for (const face of [1, -1]) solids.add(under.side(face), P.belly);
  }
}

function tailplanes(solids, movers) {
  const T = SU27.tail;
  for (const [side, k] of [[-1, 'L'], [1, 'R']]) {
    const plane = foil(T.stations.map(([x, y, lead, trail, thick]) => ({ at: [side * x, y], lead, trail, thick })));
    const [x, y] = T.stations[0];
    const parts = [[plane.side(1), P.top], [plane.side(-1), P.belly], [plane.web([1, 0], [1, 1]), P.line]];
    fit(solids, movers, `tail${k}`, hinged(parts, [side * x, y, T.pivot], [1, 0, 0]));
  }
}

// The panel lies on the spine, hinged at its front; a positive angle lifts its back edge.
function brake(solids, movers) {
  const B = SU27.brake;
  const spine = smooth(SU27.spine, 8).filter((r) => r[0] >= B.from && r[0] <= B.to);
  const sheet = skin(spine.map((r) => {
    const top = ring(r, 0, 0, 64);
    const near = [...top.slice(-9), ...top.slice(1, 10)].filter((p) => Math.abs(p[0]) <= B.half);
    return Array.from({ length: 9 }, (_, i) => {
      const p = near[Math.round((i / 8) * (near.length - 1))];
      return [p[0], p[1] + 0.012, p[2]];
    });
  }));
  const first = spine[0];
  fit(solids, movers, 'brake', hinged([[sheet, P.camo[0]]], [0, first[2], first[0]], [-1, 0, 0]));
}

export function buildSu27Tail(solids, movers) {
  fins(solids, movers);
  tailplanes(solids, movers);
  brake(solids, movers);
}

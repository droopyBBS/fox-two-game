// The Hornet's live glass that is not the radar: the stores, menu and FLIR pages on the left DDI, the compass page on
// the MPCD, the backup instruments and the radar warning scope (rwr-scope.js). update(r, startup) every frame; a screen is redrawn only when
// what it shows has changed, about ten times a second, one of the three per turn so their redraws
// never land in the same frame.
import * as THREE from 'three';
import { SCREEN, FACE } from './panel-numbers.js';
import { SIZE, BLACK } from './page-kit.js';
import { drawStores } from './page-stores.js';
import { drawHsi } from './page-hsi.js';
import { createF18Standby } from './standby-live.js';
import { createF18Rwr } from './rwr-scope.js';
import { drawF18AgStores, drawF18Menu } from './page-ag.js';
import { drawFlir } from './page-flir.js';
import { createF18ModeLamps } from './mode-lamps.js';
import { createPodDisplay } from '../world/pod-display.js';
import { mfdPages } from '../sim/mfd-pages.js';
import { tgp } from '../sim/tgp.js';
import { loadout } from '../sim/loadout.js';

function screen({ x, y }, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = BLACK;
  g.fillRect(0, 0, SIZE, SIZE);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map }));
  mesh.position.set(x, y, FACE + 0.005);
  let shown = null;
  return {
    mesh,
    show(on, key, draw) {
      mesh.visible = on;
      if (!on || key === shown) return;
      shown = key;
      draw(g);
      map.needsUpdate = true;
    },
  };
}

export function createF18Glass() {
  const group = new THREE.Group();
  const stores = screen(SCREEN.ddu.left, SCREEN.ddu.active);
  const map = screen(SCREEN.mpcd, SCREEN.mpcd.active);
  const standby = createF18Standby();
  const flir = createPodDisplay({ position: [SCREEN.ddu.left.x, SCREEN.ddu.left.y, FACE + 0.006], size: SCREEN.ddu.active, draw: drawFlir });
  const lamps = createF18ModeLamps();
  const warning = createF18Rwr(); // the radar warning scope and threat lights
  group.add(stores.mesh, map.mesh, standby.group, flir.mesh, lamps.group, warning.group);
  let drawn = -Infinity, turn = 0;

  function update(r, startup) {
    warning.update(r, startup);
    const powered = { stores: startup.avionics('mfd'), map: startup.avionics('readout') };
    const page = mfdPages.f18();
    lamps.update(powered.stores, mfdPages.aaSelected(), tgp.on());
    flir.update(powered.stores && page === 'flir', { fall: r.weapon?.bomb?.fall ?? null, knots: r.knots, mach: r.mach, feet: r.feet });
    stores.mesh.visible &&= powered.stores && page !== 'flir'; // off at once; on with the next redraw
    map.mesh.visible &&= powered.map;
    const now = performance.now();
    if (now - drawn < 33) return;
    drawn = now;
    turn = (turn + 1) % 3;
    if (turn === 0) standby.update(r);
    const status = r.weapon;
    const hung = loadout.stations('f18').map((s) => loadout.slots(s.id, 'f18').filter(Boolean).length + (loadout.on(s.id, 'f18') ?? '')).join();
    const ground = tgp.on();
    if (turn === 1) stores.show(powered.stores && page !== 'flir', `${page}|${ground}|${status?.name}|${r.rounds}|${hung}`, (g) => {
      if (page === 'menu') drawF18Menu(g);
      else if (ground) drawF18AgStores(g, status, r.rounds);
      else drawStores(g, status, r.rounds);
    });
    // The home runway starts at north 0, east 0.
    const hsi = {
      heading: r.heading,
      bearing: (Math.atan2(-r.east, -r.north) * 180) / Math.PI,
      miles: Math.hypot(r.north, r.east) / 1852,
      speed: Math.hypot(...r.track) * 1.943844,
    };
    if (turn === 2) map.show(powered.map, [hsi.heading, hsi.bearing, hsi.miles * 10, hsi.speed].map(Math.round).join(), (g) => drawHsi(g, hsi));
  }
  return { group, update };
}

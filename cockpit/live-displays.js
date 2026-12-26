// The F-16's small live displays: stores page (left screen), keypad text window, stand-by flight
// display, fuel quantity indicator and warning scope. Their places are set by the panel builders
// (SPOTS in panel-section.js). Each is redrawn only when what it shows has changed, and only one is
// looked at per frame, so two canvases are never redrawn in the same frame.
import * as THREE from 'three';
import { SPOTS } from './panel-section.js';
import { drawRwr, rwrSymbols, RWR_SIZE } from './page-rwr.js';
import { rwr as warnings } from '../sim/rwr.js';
import { rwrPanel } from '../sim/rwr-panel.js';
import { drawSms, SMS_SIZE } from './page-sms.js';
import { drawStandby, drawFuel, drawDed, STANDBY_SIZE, FUEL_SIZE, DED_SIZE } from './page-instruments.js';
import { smsPage, fuelReading, cniLines, standbyValues } from '../sim/f16-pages.js';
import { armament } from '../sim/arming.js';
import { tgp } from '../sim/tgp.js';
import { clock } from '../sim/traffic.js';
import { timeOfDay } from '../world/daylight.js';

const LIT = 0xd8d8d8; // as the other screens (cockpit.js)

function display({ w, h, matrix }, [wide, tall], round = false) {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const shape = round ? new THREE.CircleGeometry(w / 2, 32) : new THREE.PlaneGeometry(w, h);
  shape.applyMatrix4(matrix);
  const material = new THREE.MeshBasicMaterial({ map, color: 0 }); // black until powered
  let shown = null;
  return {
    mesh: new THREE.Mesh(shape, material),
    power(on) { material.color.set(on ? LIT : 0x000000); },
    show(key, draw) {
      if (key === shown) return;
      shown = key;
      draw(g);
      map.needsUpdate = true;
    },
  };
}

export function createF16Displays() {
  const sms = display(SPOTS.sms, [SMS_SIZE, SMS_SIZE]);
  const ded = display(SPOTS.ded, DED_SIZE);
  const standby = display(SPOTS.standby, STANDBY_SIZE);
  const fuel = display(SPOTS.fuel, FUEL_SIZE);
  const rwr = display(SPOTS.rwr, RWR_SIZE, true);
  const all = [sms, ded, standby, fuel, rwr];
  const group = new THREE.Group();
  group.add(...all.map((d) => d.mesh));
  let turn = 0;

  // r: the jet's readings. startup: sim/engine-start.js. Call every frame.
  function update(r, startup) {
    const powered = startup.powered();
    sms.power(startup.avionics('mfd'));
    ded.power(startup.avionics('ufc'));
    standby.power(powered); // stand-by instruments need only aircraft power
    fuel.power(powered);
    rwr.power(startup.lights().mainGen && rwrPanel.power()); // the generator and its own POWER button
    turn = (turn + 1) % 5;
    if (turn === 0 && startup.avionics('mfd')) {
      const page = smsPage({ weapon: r.weapon?.name ?? null, ground: tgp.on(), master: armament.master(), rounds: r.rounds });
      sms.show(JSON.stringify(page), (g) => drawSms(g, page));
    } else if (turn === 1 && startup.avionics('ufc')) {
      const lines = cniLines(timeOfDay.hour * 3600 + clock.seconds);
      ded.show(lines.join('|'), (g) => drawDed(g, lines));
    } else if (turn === 2 && powered && !r.ejected) { // after ejecting, the readings are yours, not the jet's
      const v = standbyValues(r);
      standby.show(Object.values(v).join(), (g) => drawStandby(g, v));
    } else if (turn === 3 && powered) {
      const reading = fuelReading(startup.state.fuel);
      fuel.show(reading.total, (g) => drawFuel(g, reading));
    } else if (turn === 4) {
      // Ejected or dark, the scope is left empty. The blink follows the flight's clock.
      const own = { north: r.north, east: r.east, altitude: r.altitude, heading: (r.heading * Math.PI) / 180 };
      const view = rwrPanel.scope(r.ejected ? [] : warnings.list(own));
      const symbols = rwrSymbols(view.list, Math.floor(clock.seconds * 4) % 2 === 0, view.separate);
      const test = view.test && !r.ejected;
      rwr.show(JSON.stringify([test, symbols]), (g) => drawRwr(g, symbols, test));
    }
  }

  return { group, update };
}

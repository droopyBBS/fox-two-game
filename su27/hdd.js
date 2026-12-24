// The one cathode-ray display, top right: the head-down display of the SEI-31 in its navigation
// picture (the runway, the line home, your own aircraft, the scale and the speed), green on a dark
// tube. Radar and infra-red pictures come with the weapons.
import * as THREE from 'three';
import { PANEL, HDD } from '../config/su27-layout.js';
import { F16 } from '../config/f16.js';
import { canvas2d } from './canvas.js';

const GREEN = '#4cf58c';
const W = 320, H = 262;
const SCALES = [2, 5, 10, 20, 40, 80, 160]; // km from the aircraft mark to the top

export function createSu27Display() {
  const face = canvas2d(W, H);
  const g = face.g;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...HDD.screen), new THREE.MeshBasicMaterial({ map: face.map }));
  mesh.position.set(HDD.at[0], HDD.at[1], PANEL + 0.006);
  let last = -Infinity, was = null;

  const line = (...points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };

  function draw(r) {
    g.fillStyle = '#07100c';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = g.fillStyle = GREEN;
    g.lineWidth = 3;
    g.font = 'bold 20px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const home = Math.hypot(F16.runway.south - r.north, r.east) / 1000; // km
    const scale = SCALES.find((s) => s > home * 1.15) ?? SCALES.at(-1);
    const own = [W / 2, H * 0.68], per = (H * 0.56) / (scale * 1000);
    const turn = r.heading * Math.PI / 180;
    // A place north and east on the ground, onto the screen, heading up.
    const at = (north, east) => {
      const n = north - r.north, e = east - r.east;
      const ahead = n * Math.cos(turn) + e * Math.sin(turn), right = e * Math.cos(turn) - n * Math.sin(turn);
      return [own[0] + right * per, own[1] - ahead * per];
    };
    const south = at(F16.runway.south, 0), north = at(F16.runway.south + 2400, 0);
    g.lineWidth = 7;
    line(south, north);
    g.lineWidth = 2;
    g.setLineDash([9, 7]);
    line(own, south);
    g.setLineDash([]);
    g.beginPath(); g.arc(south[0], south[1], 7, 0, Math.PI * 2); g.stroke();
    line(south, at(F16.runway.south - 8000, 0)); // the approach line
    // Your own aircraft.
    g.lineWidth = 3;
    line([own[0], own[1] - 14], [own[0], own[1] + 12]);
    line([own[0] - 11, own[1]], [own[0] + 11, own[1]]);
    line([own[0] - 6, own[1] + 12], [own[0] + 6, own[1] + 12]);
    // Scale bar, true speed, heading.
    line([24, H - 30], [24, H - 24], [70, H - 24], [70, H - 30]);
    g.fillText(String(scale / 5), 47, H - 38);
    const speed = String(Math.round(r.speed * 3.6 / 10) * 10);
    g.strokeRect(W - 76, H - 40, 58, 28);
    g.fillText(speed, W - 47, H - 25);
    g.fillText(String(Math.round(r.heading) % 360).padStart(3, '0'), W / 2, 16);
    line([W / 2 - 7, 40], [W / 2, 30], [W / 2 + 7, 40], [W / 2 - 7, 40]);
    g.fillText('МРШ', 32, 18);
    g.fillText(`${home.toFixed(1)}`, W - 36, 18);
    face.map.needsUpdate = true;
  }

  // Five times a second while lit; dark without power.
  function update(r, lit, now = performance.now()) {
    if (!lit) {
      if (was !== false) {
        g.fillStyle = '#0a0d0c';
        g.fillRect(0, 0, W, H);
        face.map.needsUpdate = true;
        was = false;
      }
      return;
    }
    if (was && now - last < 200) return;
    was = true;
    last = now;
    draw(r);
  }

  return { mesh, update };
}

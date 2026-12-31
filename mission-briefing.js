// A mission's orders: a card right of the HUD until you have taken off, how to attack on it again near
// the target, and the radio reading the orders once at the start. The words are in config/missions.js and config/radio.js.
import * as THREE from 'three';
import { MISSIONS, MISSION as M } from './config/missions.js';

export function createMissionBriefing() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(M.card.width, M.card.height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false }));
  mesh.position.set(...M.card.position);
  mesh.lookAt(0, 0, 0);
  mesh.renderOrder = 14;
  mesh.visible = false;
  let drawn = '', run = null, time = 0, read = false;

  function draw(title, paragraphs) {
    g.clearRect(0, 0, 640, 512);
    g.fillStyle = '#10151cd8';
    g.fillRect(0, 0, 640, 512);
    g.textBaseline = 'middle';
    g.fillStyle = '#ffd84a';
    g.font = 'bold 36px sans-serif';
    g.fillText(title, 20, 34);
    g.fillStyle = '#fff';
    g.font = '29px sans-serif';
    let y = 88;
    for (const paragraph of paragraphs) {
      let row = '';
      for (const word of paragraph.split(' ')) {
        const longer = row ? `${row} ${word}` : word;
        if (row && g.measureText(longer).width > 600) {
          g.fillText(row, 20, y);
          y += 34;
          row = word;
        } else row = longer;
      }
      g.fillText(row, 20, y);
      y += 46;
    }
    texture.needsUpdate = true;
  }

  // active: flying, not paused, crashed or ejected. now: the mission's { id, run, flown, near }, or null.
  // Returns the radio lines to say this frame.
  function update(dt, active, now) {
    mesh.visible = active && !!now && (!now.flown || now.near);
    if (!now || !active) return [];
    if (now.run !== run) { run = now.run; time = 0; read = false; }
    const mission = MISSIONS[now.id];
    const page = `${now.id}/${now.flown}`;
    if (drawn !== page) {
      drawn = page;
      if (now.flown) draw('ATTACK', mission.attack);
      else draw(mission.title, mission.card);
    }
    if (read || (time += dt) < M.briefDelay) return [];
    read = true;
    return mission.radio;
  }

  return { mesh, update };
}

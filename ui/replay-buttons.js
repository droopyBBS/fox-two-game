// The replay's floating buttons: point at one with a controller and pull the trigger, or on the
// desktop click it with the mouse.
// Where they are and what counts as a press is in replay-press.js.
import * as THREE from 'three';
import { CRASH } from '../config/crash.js';
import { buttonSpots, buttonAt, createPresses, clicked } from './replay-press.js';
import { createReplayStatus } from './replay-status.js';

const B = CRASH.buttons;

export function createReplayButtons(parent) {
  const group = new THREE.Group();
  group.visible = false;
  parent.add(group);
  const beam = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, fog: false }));
  beam.renderOrder = 43;
  beam.frustumCulled = false;
  beam.visible = false;
  group.add(beam);
  const readout = createReplayStatus(group);

  const made = []; // { mesh, canvas, drawn }
  const presses = createPresses();
  let list = [];   // [{ id, label, row }]
  let rows = [];   // the row of each
  let eye = null;  // the camera the buttons were last drawn through
  let click = null; // a button clicked with the mouse, not yet acted on
  let down = null;
  const ray = new THREE.Raycaster();

  window.addEventListener('pointerdown', (e) => { down = e.button === 0 && e.target?.tagName === 'CANVAS' ? { x: e.clientX, y: e.clientY } : null; });
  window.addEventListener('pointerup', (e) => {
    const was = down;
    down = null;
    if (!group.visible || !eye || !clicked(was, { x: e.clientX, y: e.clientY })) return;
    ray.setFromCamera({ x: (e.clientX / window.innerWidth) * 2 - 1, y: 1 - (e.clientY / window.innerHeight) * 2 }, eye);
    const hit = made.findIndex((b) => b.mesh.visible && ray.intersectObject(b.mesh).length);
    if (hit >= 0 && hit < list.length) click = list[hit].id;
  });

  function make() {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = Math.round(320 * B.height / B.width);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(B.width, B.height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false }));
    mesh.renderOrder = 42; // over the fire and the black of the crash (world/crash-view.js)
    mesh.onBeforeRender = (renderer, scene, camera) => { eye = renderer.xr.isPresenting ? null : camera; };
    group.add(mesh);
    return { mesh, canvas, drawn: '' };
  }

  // on: the one picked already.
  function draw(button, label, lit, on) {
    const state = `${label}/${lit}/${!!on}`;
    if (button.drawn === state) return;
    button.drawn = state;
    const { canvas } = button, g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = lit ? '#2f7d46' : on ? '#7a5a1e' : '#232c38';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = '#9fb0c3';
    g.lineWidth = 6;
    g.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 60px sans-serif';
    g.fillText(label, canvas.width / 2, canvas.height / 2);
    button.mesh.material.map.needsUpdate = true;
  }

  return {
    // Call every frame they are wanted. buttons: [{ id, label, on, hidden, row }], side by side.
    // on: picked already. hidden: not there now, its place left empty. row: 0 (top) if left out.
    // status: the readout under them (ui/replay-status.js), or null.
    show(buttons, status = null) {
      list = buttons;
      rows = list.map((b) => b.row ?? 0);
      readout.show(status);
      const spots = buttonSpots(rows);
      while (made.length < list.length) made.push(make());
      made.forEach((button, i) => {
        button.mesh.visible = i < list.length && !list[i].hidden;
        if (i >= list.length) return;
        button.mesh.position.set(spots[i].x, spots[i].y, spots[i].z);
        if (!button.drawn.startsWith(`${list[i].label}/`)) draw(button, list[i].label, false, list[i].on);
      });
      group.visible = true;
    },
    // hands: { left, right } from input/hands.js. Returns the id of the button pressed, or null.
    update(hands = {}) {
      if (!group.visible) return null;
      let pressed = click;
      click = null;
      const lit = new Set();
      beam.visible = false;
      for (const side of ['right', 'left']) {
        const hand = hands[side];
        if (!hand) continue; // not tracked is not "let go"
        let hit = buttonAt(hand.aim.origin, hand.aim.direction, rows);
        if (hit && list[hit.index].hidden) hit = null;
        const index = presses.update(side, hand.trigger, hit ? hit.index : -1);
        if (index >= 0) pressed = list[index].id;
        if (!hit) continue;
        lit.add(hit.index);
        if (beam.visible) continue;
        const points = beam.geometry.attributes.position;
        const { origin } = hand.aim;
        points.setXYZ(0, origin.x, origin.y, origin.z);
        points.setXYZ(1, hit.x, hit.y, hit.z);
        points.needsUpdate = true;
        beam.visible = true;
      }
      list.forEach((button, i) => draw(made[i], button.label, lit.has(i), button.on));
      return pressed;
    },
    // Gone, and a trigger held now will not count when they come back.
    hide() {
      group.visible = beam.visible = false;
      click = down = null;
      presses.reset();
    },
  };
}

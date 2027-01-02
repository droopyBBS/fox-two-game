// The clipboard that pops up in front of you when a mission ends: what you scored, and what next.
// Squeeze grip on it (or pointing at it) to pick it up and move it; it stays where you let go. Point
// and pull the trigger for a button. Arrows and Enter on a keyboard. The menu owns it (ui/menu.js).
import * as THREE from 'three';
import { CLIPBOARD as C } from '../config/missions.js';
import { COCKPIT } from '../config/cockpit.js';

const PX = { w: 640, h: 880 };
const POP_MS = 250;
const BUTTON = { top: 770, height: 84, gap: 12, side: 28 };

// onChoose(id): 'retryMission', 'missionMenu' or 'resume'.
export function createScoreClipboard(parent, { onChoose }) {
  const canvas = document.createElement('canvas');
  canvas.width = PX.w;
  canvas.height = PX.h;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const board = new THREE.Group();
  const layer = (geometry, look, z, order) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ transparent: true, fog: false, ...look }));
    mesh.position.z = z;
    mesh.renderOrder = order; // after the HUD and the cockpit's overlays
    board.add(mesh);
    return mesh;
  };
  layer(new THREE.BoxGeometry(C.width + 0.02, C.height + 0.035, 0.006), { color: 0x7a5230 }, -0.004, 20);
  layer(new THREE.PlaneGeometry(C.width, C.height), { map: texture }, 0, 21);
  layer(new THREE.BoxGeometry(0.085, 0.022, 0.012), { color: 0x9aa1a8 }, 0.004, 22).position.y = C.height / 2 + 0.006;
  layer(new THREE.BoxGeometry(0.045, 0.012, 0.01), { color: 0x6d747b }, 0.004, 22).position.y = C.height / 2 + 0.022;
  const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, fog: false }));
  beam.renderOrder = 23;
  beam.frustumCulled = false;
  board.visible = beam.visible = false;
  parent.add(board, beam);

  let result = null, buttons = [], selected = 0, openedAt = 0;
  let holder = null; // 'left' or 'right'
  const held = { trigger: {}, squeeze: {} };
  const offset = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const inverse = new THREE.Quaternion(), from = new THREE.Vector3(), way = new THREE.Vector3(), spot = new THREE.Vector3();

  function draw() {
    const { title, reason, win, score } = result;
    g.fillStyle = '#f1ecdc';
    g.fillRect(0, 0, PX.w, PX.h);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = win ? '#1f6b34' : '#9c2a22';
    g.font = 'bold 52px sans-serif';
    g.fillText(title, PX.w / 2, 62);
    g.fillStyle = '#222';
    g.font = '25px sans-serif';
    const lines = [''];
    for (const word of reason.split(' ')) {
      const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (lines.at(-1) && g.measureText(longer).width > PX.w - 60) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    lines.forEach((line, i) => g.fillText(line, PX.w / 2, 112 + i * 30));
    score.rows.forEach((row, i) => {
      const y = 200 + i * 54;
      g.fillStyle = '#b9b19a';
      g.fillRect(28, y + 26, PX.w - 56, 2);
      g.textAlign = 'left';
      g.font = 'bold 34px sans-serif';
      g.fillStyle = row.done ? '#1f6b34' : '#9c2a22';
      if (row.done !== null) g.fillText(row.done ? '✓' : '✗', 32, y);
      g.fillStyle = '#222';
      g.font = '28px sans-serif';
      g.fillText(row.label, 76, y);
      g.textAlign = 'right';
      g.fillText(`${row.points} / ${row.of}`, PX.w - 32, y);
    });
    g.textAlign = 'left';
    g.font = 'bold 36px sans-serif';
    g.fillText(`SCORE ${score.total} / ${score.of}`, 32, 660);
    g.textAlign = 'right';
    g.fillStyle = win ? '#1f6b34' : '#9c2a22';
    g.font = 'bold 110px sans-serif';
    g.fillText(score.grade, PX.w - 36, 672);
    g.textAlign = 'center';
    g.font = 'bold 30px sans-serif';
    const wide = (PX.w - 2 * BUTTON.side - (buttons.length - 1) * BUTTON.gap) / buttons.length;
    buttons.forEach((button, i) => {
      button.left = BUTTON.side + i * (wide + BUTTON.gap);
      button.width = wide;
      g.fillStyle = i === selected ? '#2f7d46' : '#2b3440';
      g.fillRect(button.left, BUTTON.top, wide, BUTTON.height);
      g.fillStyle = '#fff';
      g.fillText(button.label, button.left + wide / 2, BUTTON.top + BUTTON.height / 2);
    });
    texture.needsUpdate = true;
  }

  // Where a hand points on the board: { px, py, at (in the jet) } in the paper's pixels, or null.
  function aimed(hand) {
    inverse.copy(board.quaternion).invert();
    from.copy(hand.aim.origin).sub(board.position).applyQuaternion(inverse);
    way.copy(hand.aim.direction).applyQuaternion(inverse);
    if (way.z >= -1e-4 || from.z <= 0) return null;
    const x = from.x - (way.x * from.z) / way.z, y = from.y - (way.y * from.z) / way.z;
    if (Math.abs(x) > C.width / 2 || Math.abs(y) > C.height / 2) return null;
    return { px: (x / C.width + 0.5) * PX.w, py: (0.5 - y / C.height) * PX.h, at: spot.set(x, y, 0).applyQuaternion(board.quaternion).add(board.position) };
  }

  const near = (hand) => {
    const p = from.copy(hand.position).sub(board.position).applyQuaternion(inverse.copy(board.quaternion).invert());
    return Math.abs(p.x) < C.width / 2 + C.grab && Math.abs(p.y) < C.height / 2 + C.grab && Math.abs(p.z) < C.grab + 0.02;
  };

  function choose(i) {
    const { id } = buttons[i];
    close();
    onChoose(id);
  }

  // result: { win, title, reason, score } (sim/mission.js).
  function open(next, now = performance.now()) {
    result = next;
    buttons = [{ id: 'retryMission', label: next.win ? 'Fly again' : 'Retry' }, { id: 'missionMenu', label: 'Menu' }];
    if (next.win) buttons.push({ id: 'resume', label: 'Keep flying' });
    selected = 0;
    holder = null;
    // A trigger or grip already held when it pops up does nothing.
    for (const side of ['left', 'right']) held.trigger[side] = held.squeeze[side] = true;
    board.position.set(...C.position);
    // Facing your eyes, worked out in the jet's own frame: the jet may still be tipped as it opens.
    spot.set(0, -COCKPIT.eyeDrop, 0);
    board.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(spot, board.position, board.up));
    openedAt = now;
    board.visible = true;
    board.scale.setScalar(0.01);
    draw();
  }

  function close() {
    board.visible = beam.visible = false;
    holder = null;
  }

  // hands: { left, right } from input/hands.js.
  function update(hands, now = performance.now()) {
    if (!board.visible) return;
    const t = Math.min(1, (now - openedAt) / POP_MS);
    board.scale.setScalar(Math.max(0.01, 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2)); // grows, a little over
    beam.visible = false;
    for (const side of ['right', 'left']) {
      const hand = hands[side];
      if (!hand && holder === side) holder = null; // the controller dropped out
      if (!hand || !board.visible) continue;
      const clicked = hand.trigger && !held.trigger[side], squeezed = hand.squeeze && !held.squeeze[side];
      held.trigger[side] = hand.trigger;
      held.squeeze[side] = hand.squeeze;
      if (squeezed && !holder && (near(hand) || aimed(hand))) {
        holder = side;
        inverse.copy(hand.quaternion).invert();
        offset.q.copy(inverse).multiply(board.quaternion);
        offset.p.copy(board.position).sub(hand.position).applyQuaternion(inverse);
        hand.pulse?.();
      }
      if (holder === side) {
        if (!hand.squeeze) holder = null;
        else {
          board.quaternion.copy(hand.quaternion).multiply(offset.q);
          board.position.copy(offset.p).applyQuaternion(hand.quaternion).add(hand.position);
          continue; // the holding hand presses nothing
        }
      }
      const hit = !beam.visible && aimed(hand);
      if (!hit) continue;
      const points = beam.geometry.attributes.position;
      points.setXYZ(0, hand.aim.origin.x, hand.aim.origin.y, hand.aim.origin.z);
      points.setXYZ(1, hit.at.x, hit.at.y, hit.at.z);
      points.needsUpdate = true;
      beam.visible = true;
      const i = buttons.findIndex((b) => hit.px >= b.left && hit.px <= b.left + b.width && hit.py >= BUTTON.top && hit.py <= BUTTON.top + BUTTON.height);
      if (i < 0) continue;
      if (i !== selected) { selected = i; draw(); }
      if (clicked) choose(i);
    }
  }

  function key(code) {
    if (!board.visible) return;
    const step = code === 'ArrowRight' || code === 'ArrowDown' ? 1 : code === 'ArrowLeft' || code === 'ArrowUp' ? -1 : 0;
    if (step) { selected = (selected + step + buttons.length) % buttons.length; draw(); }
    if (code === 'Enter') choose(selected);
  }

  return { open, close, update, key, isOpen: () => board.visible };
}

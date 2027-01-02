// Main menu (on loading) and pause menu: point with a controller and pull the trigger.
// Arrows and Enter on a keyboard.
import * as THREE from 'three';
import { mic } from '../input/mic-switch.js';
import { captions } from './captions.js';
import { loadout } from '../sim/loadout.js';
import { airframe } from '../sim/airframe.js';
import { DAYLIGHT } from '../config/daylight.js';
import { hourAt, drawSlider } from './menu-slider.js';
import { MENU, ITEMS, MAIN_ITEMS, PLAY_ITEMS, OPTIONS_ITEMS, BEGINNER_ITEMS, LOADOUT_ITEMS, A10_LOADOUT_ITEMS, SU27_LOADOUT_ITEMS, STARTUP_ITEMS, FIGHT_ITEMS, RESULT_ITEMS, MISSION_ITEMS, panelHeight, pointAt } from './menu-layout.js';
import { skill } from '../sim/bandit-pilot.js';
import { enemyKind } from '../sim/enemy-kind.js';
import { drawSplit } from './menu-rows.js';
import { createScoreClipboard } from './score-clipboard.js';
import { BUILD } from '../config/build.js';

// Pages that open from a row, and the title of each list.
const PAGES = { play: PLAY_ITEMS, options: OPTIONS_ITEMS, beginner: BEGINNER_ITEMS, loadout: LOADOUT_ITEMS, startups: STARTUP_ITEMS, fighting: FIGHT_ITEMS, missions: MISSION_ITEMS };
const TITLES = new Map([[MAIN_ITEMS, 'FOX-TWO VR'], [PLAY_ITEMS, 'PLAY'], [OPTIONS_ITEMS, 'OPTIONS'], [BEGINNER_ITEMS, 'BEGINNER'], [LOADOUT_ITEMS, 'LOADOUT'], [SU27_LOADOUT_ITEMS, 'LOADOUT'], [A10_LOADOUT_ITEMS, 'LOADOUT'], [STARTUP_ITEMS, 'STARTUPS'], [FIGHT_ITEMS, 'FIGHTING'], [MISSION_ITEMS, 'MISSIONS']]);
const LOST_ITEMS = RESULT_ITEMS.filter((item) => item.id !== 'resume');
const POP_MS = 250; // the menu grows to full size in this long when it opens

// onChoose(id) does the action. volume() returns 0..1.5 for the label.
// stopped(side) says whether that thumbstick is stopped (anti stick drift).
// time: { get(), set(hour) } is the time of day, 0 to 24, for the slider row.
// jetName() is the picked jet's name, for the Loadout page's first row.
export function createMenu(parent, { onChoose, volume, stopped, time, jetName = () => '' }) {
  const canvas = document.createElement('canvas');
  canvas.width = MENU.canvasWidth;
  canvas.height = MENU.canvasHeight;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(MENU.width, MENU.height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, fog: false })
  );
  panel.position.set(0, MENU.y, MENU.z);
  panel.renderOrder = 20; // always in front of the cockpit

  const beam = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, fog: false })
  );
  beam.renderOrder = 21;
  beam.frustumCulled = false;
  panel.visible = beam.visible = false;
  parent.add(panel, beam);

  let items = MAIN_ITEMS; // until the first start is chosen, then the pause list for good
  let trail = [];       // the lists to go back to, from a page opened off another
  let title = true;     // still on the title screens, no start chosen yet
  let shape = 1;        // how much of the canvas the list uses
  let openedAt = 0;
  let selected = 0;
  let half = 0; // which half of a split row is picked
  let drawn = '';
  let verdict = '';   // how the last fight ended
  let sliding = null; // which hand is dragging the time slider
  const pulled = { left: true, right: true };

  const OWN_ROWS = { a10: A10_LOADOUT_ITEMS, su27: SU27_LOADOUT_ITEMS }; // the others share a page
  const loadoutRows = () => OWN_ROWS[airframe()] ?? LOADOUT_ITEMS;
  const onLoadoutPage = () => items === LOADOUT_ITEMS || Object.values(OWN_ROWS).includes(items);

  function draw() {
    if (onLoadoutPage() && items !== loadoutRows()) { items = loadoutRows(); fit(); } // the jet was just changed
    const level = Math.round(volume() * 100);
    const state = `${items[0].id}/${selected}/${half}/${level}/${stopped('left')}/${stopped('right')}/${mic.isOff()}/${captions.isOn()}/${time.get()}/${jetName()}/${loadout.version()}/${skill.name()}/${enemyKind.name()}/${verdict}`;
    if (drawn === state) return;
    drawn = state;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#10151cf2';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.font = 'bold 40px sans-serif';
    const name = items === RESULT_ITEMS || items === LOST_ITEMS ? verdict : TITLES.get(items) ?? 'PAUSED';
    g.fillText(items === ITEMS || items === OPTIONS_ITEMS ? `${name}   volume ${level}%` : name, canvas.width / 2, MENU.titleHeight / 2);
    g.font = '20px sans-serif';
    g.fillStyle = '#9fb0c3';
    g.fillText(`Build ${BUILD}`, canvas.width / 2, MENU.titleHeight - 12);
    g.fillStyle = '#fff';
    g.font = '36px sans-serif';
    items.forEach((item, i) => {
      const top = MENU.titleHeight + i * MENU.rowHeight;
      if (item.split) { drawSplit(g, canvas.width, item, i, top, { selected, half, stopped }); return; }
      if (item.slider) { drawSlider(g, top, MENU.rowHeight, time.get(), i === selected); return; }
      const on = item.id === 'noMic' && mic.isOff();
      g.fillStyle = on ? (i === selected ? '#b03a3a' : '#7d2f2f') : i === selected ? '#2f7d46' : '#232c38';
      g.fillRect(20, top + 5, canvas.width - 40, MENU.rowHeight - 10);
      g.fillStyle = '#fff';
      g.fillText(item.id === 'noMic' ? `No microphone: ${on ? 'ON' : 'OFF'}` : item.id === 'captions' ? `Captions: ${captions.isOn() ? 'ON' : 'OFF'}` : item.id === 'airframe' ? `Jet: ${jetName()}` : item.id === 'skill' ? `Enemy: ${skill.name()}` : item.id === 'enemyJet' ? `Enemy jet: ${enemyKind.name()}` : item.label, canvas.width / 2, top + MENU.rowHeight / 2);
    });
    texture.needsUpdate = true;
  }

  // Short lists get a short panel: show only the top of the canvas, with the top edge staying put.
  function fit() {
    shape = panelHeight(items) / MENU.canvasHeight;
    texture.repeat.set(1, shape);
    texture.offset.set(0, 1 - shape);
    panel.position.y = MENU.y + MENU.height / 2 - (MENU.height * shape) / 2;
  }

  // Opening grows the panel from its middle, with a little overshoot.
  function pop(now = performance.now()) {
    const t = Math.min(1, (now - openedAt) / POP_MS);
    const size = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    panel.scale.set(size, size * shape, 1);
  }

  function setOpen(open) {
    panel.visible = open;
    beam.visible = false;
    // A trigger already held when the menu opens must not count as a click.
    pulled.left = pulled.right = true;
    selected = 0;
    drawn = '';
    openedAt = performance.now();
    if (open) { fit(); pop(openedAt); draw(); }
  }

  function close() {
    clipboard.close();
    items = ITEMS;
    trail = [];
    title = false;
    setOpen(false);
  }

  function turnTo(list) {
    items = list;
    selected = 0;
    fit();
    pop();
    draw();
  }

  function choose(id) {
    if (typeof id === 'object') { onChoose(id.split[half]); draw(); return; } // a split row
    if (PAGES[id]) {
      trail.push(items);
      turnTo(id === 'loadout' ? loadoutRows() : PAGES[id]);
      return;
    }
    if (id === 'back') {
      turnTo(trail.pop() ?? MAIN_ITEMS);
      return;
    }
    if (id === 'resume') close();
    onChoose(id);
    if (panel.visible) draw();
  }

  // A mission's score (ui/score-clipboard.js). It stands in for the menu while it is up.
  const clipboard = createScoreClipboard(parent, { onChoose: (id) => (id === 'missionMenu' ? pauseList() : onChoose(id)) });
  function pauseList() {
    clipboard.close();
    items = ITEMS;
    trail = [];
    setOpen(true);
  }

  // hands: { left, right } from input/hands.js. Right hand wins if both point at it.
  function update(hands) {
    if (clipboard.isOpen()) { clipboard.update(hands); return; }
    if (!panel.visible) return;
    pop();
    beam.visible = false;
    for (const side of ['right', 'left']) {
      if (!panel.visible) break; // the other hand has just chosen a start
      const hand = hands[side];
      const clicked = !!hand?.trigger && !pulled[side];
      if (hand) pulled[side] = !!hand.trigger; // not tracked yet is not "let go"
      if (hand && !hand.trigger && sliding === side) sliding = null;
      if (!hand || beam.visible) continue;
      const hit = pointAt(hand.aim.origin, hand.aim.direction, items);
      if (!hit) continue;
      const { origin } = hand.aim;
      const points = beam.geometry.attributes.position;
      points.setXYZ(0, origin.x, origin.y, origin.z);
      points.setXYZ(1, hit.x, hit.y, hit.z);
      points.needsUpdate = true;
      beam.visible = true;
      if (hit.row >= 0) { selected = hit.row; half = hit.half; }
      if (clicked && items[hit.row]?.slider) sliding = side;
      if (sliding === side) time.set(hourAt(hit.across)); // dragging along the slider, even off its row
      else if (clicked && hit.row >= 0) choose(items[hit.row].split ? items[hit.row] : items[hit.row].id);
    }
    if (panel.visible) draw();
  }

  function key(code) {
    if (clipboard.isOpen()) { clipboard.key(code); return; }
    if (!panel.visible) return;
    if (code === 'ArrowDown') selected = (selected + 1) % items.length;
    if (code === 'ArrowUp') selected = (selected + items.length - 1) % items.length;
    const onSlider = items[selected].slider;
    if (onSlider && (code === 'ArrowLeft' || code === 'ArrowRight')) {
      time.set(time.get() + (code === 'ArrowLeft' ? -1 : 1) * DAYLIGHT.nudge);
    } else {
      if (code === 'ArrowLeft') half = 0;
      if (code === 'ArrowRight') half = 1;
    }
    if (code === 'Enter' && !onSlider) choose(items[selected].split ? items[selected] : items[selected].id);
    if (panel.visible) draw();
  }

  // The main menu only closes by choosing a start. Elsewhere the button goes back a page.
  function toggle() {
    if (clipboard.isOpen()) pauseList();
    else if (trail.length) turnTo(trail.pop());
    else if (items !== MAIN_ITEMS) setOpen(!panel.visible);
  }

  // The main menu: hidden while the opening plays, then popped up.
  function show() {
    items = MAIN_ITEMS;
    trail = [];
    title = true;
    setOpen(true);
  }
  function hide() {
    title = true;
    panel.visible = beam.visible = false;
  }

  // A fight or a mission is over: its result over the choices. null: nothing to say.
  // text: a line, or a mission's { win, title, reason } (sim/mission.js).
  function result(text) {
    if (!text) return;
    if (text.title) {
      setOpen(false);
      items = ITEMS;
      trail = [];
      clipboard.open(text);
      return;
    }
    verdict = text;
    // After a loss the next fight is already loaded behind it, so there is nothing to keep flying.
    items = text === 'YOU WON' || text === 'AREA CLEAR' ? RESULT_ITEMS : LOST_ITEMS;
    trail = [ITEMS];
    setOpen(true);
  }

  return { update, key, toggle, close, show, hide, result, isOpen: () => panel.visible || clipboard.isOpen(), onClipboard: clipboard.isOpen, onLoadout: () => panel.visible && onLoadoutPage(), onTitle: () => title };
}

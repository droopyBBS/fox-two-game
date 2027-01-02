// The radio as a whole: what the pilot says, what the tower answers, and the captions.
import { createTower } from './atc-logic.js';
import { createRadio } from './radio.js';
import { createVoice } from './voice.js';
import { createRadioControl } from './radio-control.js';
import { createBoomRadio } from './boom-logic.js';
import { createRadioCaption } from '../ui/radio-caption.js';
import { captions } from '../ui/captions.js';
import { helper } from '../sim/helper-calls.js';
import { pilotCalls } from '../sim/pilot-calls.js';

const NO_POWER = { by: 'pilot', text: 'RADIO HAS NO POWER: switch the generator on first' };

export function createRadioSession(renderer, sound) {
  const tower = createTower();
  const boom = createBoomRadio(); // the tanker's, when one is out
  const radio = createRadio(sound);
  const caption = createRadioCaption();
  let radioKey = false; // the desktop key, C
  const voice = createVoice();
  const radioControl = createRadioControl(voice);
  renderer.xr.addEventListener('sessionstart', voice.prepare); // voice is for VR only
  for (const i of [0, 1]) {
    for (const type of ['selectstart', 'squeezestart']) renderer.xr.getController(i).addEventListener(type, voice.unlock);
  }

  function reset(onGround, cleared) {
    tower.reset(!onGround, cleared);
    radio.reset();
    boom.reset();
    pilotCalls.take();
  }

  // Call every frame. active: false while paused or crashed, which drops anything being said.
  function update(dt, { active, hands, r, startup, controls, lines = [] }) {
    if (active) {
      const speaking = radioControl.update(!!hands.right?.thumbPress, radioKey);
      const asked = radio.busy() ? null : radioControl.take(); // waits for the radio to be free
      const powered = startup.lights().mainGen;
      // Asked of the tanker or the tower: only one of them answers.
      const toBoom = !!asked && boom.takes(asked.request, r);
      const calls = tower.step(dt, {
        r, complete: startup.complete(), powered,
        request: toBoom ? null : asked?.request, throttle: controls.state.throttle, parked: controls.state.parked,
      });
      calls.push(...boom.step({ r, powered, request: toBoom ? asked.request : null }));
      if (asked && !powered) calls.push(NO_POWER); // the tower stays silent: say why
      if (asked?.say) calls.unshift(asked.say); // what was heard, shown first
      calls.push(...lines); // the instructor's
      const said = pilotCalls.take(); // "Magnum": nobody presses anything for it
      if (powered) calls.push(...said);
      const heard = radio.update(dt, calls, r.pullUp || !!speaking);
      if (speaking) sound.duck(); // the engine makes way for the microphone
      // The instructor's words are on the lesson card already.
      const words = speaking ?? (heard?.by === 'coach' ? null : heard);
      caption.update(captions.isOn() ? words ?? helper.current() : null); // radio words come first
    } else radioControl.cancel();
    radioKey = false;
  }

  return {
    mesh: caption.mesh,
    reset,
    update,
    talk: () => { radioKey = true; },
    mayMove: () => tower.mayMove(),
    cleared: () => tower.state.cleared,
  };
}

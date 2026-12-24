// The radio button. In VR: hold the right thumbstick and speak. The C key, and the
// thumbstick if voice does not work, simply ask for whatever fits.
import { requestIn } from './radio-phrase.js';
import { mic } from '../input/mic-switch.js';

const LISTENING = { by: 'pilot', text: '(listening: speak, then let go)' };

export function createRadioControl(voice) {
  let wasDown = false, speaking = false;
  let pending = null; // { request, say } waiting for the radio to be free

  function cancel() {
    if (speaking) voice.release();
    speaking = false;
    voice.cancel();
    pending = null;
  }

  // down: thumbstick held. key: C was pressed. Returns what to show while speaking.
  function update(down, key) {
    const pressed = down && !wasDown;
    wasDown = down;
    if (key) pending = { request: 'auto' };
    if (pressed && mic.isOff()) {
      pending = { request: 'auto', say: { by: 'pilot', text: '(radio call: no microphone)' } };
    } else if (pressed) {
      const state = voice.state();
      if (state === 'ready') {
        speaking = true;
        voice.listen();
      } else if (state === 'loading') pending = { request: 'wait' };
      else pending = { request: 'auto', say: { by: 'pilot', text: 'VOICE OFF: a press makes the call' } };
    }
    if (speaking && !down) {
      speaking = false;
      voice.release();
    }
    const heard = voice.take();
    if (heard !== null) {
      pending = {
        request: requestIn(heard) ?? 'unclear',
        say: { by: 'pilot', text: heard && heard !== '[unk]' ? `"${heard.replaceAll('[unk]', '...')}"` : `(${voice.why()})` },
      };
    }
    return speaking ? LISTENING : null;
  }

  // Hands over the waiting request, if there is one.
  function take() {
    const next = pending;
    pending = null;
    return next;
  }

  return { update, take, cancel };
}

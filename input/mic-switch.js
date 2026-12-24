// "No microphone" option: when on, a press of the right thumbstick makes the radio call for you
// (the same as the C key) and the voice recognizer is not used. Set from the Options menu.
let noMic = false;

export const mic = {
  isOff: () => noMic,
  toggle: () => { noMic = !noMic; },
};

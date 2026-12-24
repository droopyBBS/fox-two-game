// Speech to text on the headset itself, with the Vosk recognizer in voice/. Nothing is sent
// anywhere. The files are large, so they are only loaded once someone enters VR.
import { PHRASES } from './radio-phrase.js';

const TAIL = 300;  // ms still listened to after the button is let go
const GIVE_UP = 45000; // ms for the permission and the download, before the button takes over
const SILENT = 0.01;   // loudest sample below this (full scale is 1) means no real sound

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = url;
    tag.onload = resolve;
    tag.onerror = () => reject(new Error(`Could not load ${url}`));
    document.head.appendChild(tag);
  });
}

export function createVoice() {
  let state = 'off';        // off, loading, ready or failed
  let context = null, recognizer = null;
  let feeding = false;      // audio is going to the recognizer
  let finishing = false;    // waiting for the last words
  let text = '', heard = null, timer = 0;
  let chunks = 0;           // pieces of sound received during this press
  let peak = 0;             // loudest sample during this press
  let answered = false;     // the recognizer sent something back for this press

  function deliver() {
    clearTimeout(timer);
    if (finishing) heard = text.trim();
    finishing = false;
  }

  function onResult(words) {
    answered = true;
    if (words) text += ` ${words}`;
    if (!finishing) return;
    clearTimeout(timer);
    timer = setTimeout(deliver, 250); // in case more follows
  }

  async function makeRecognizer(sampleRate) {
    await loadScript(new URL('../voice/vosk.js', import.meta.url).href);
    const model = await window.Vosk.createModel(new URL('../voice/model.tar.gz', import.meta.url).href);
    const made = new model.KaldiRecognizer(sampleRate, JSON.stringify(PHRASES));
    made.on('result', (message) => onResult(message.result.text));
    return made;
  }

  async function prepare() {
    if (state !== 'off') return;
    state = 'loading';
    // A permission question that never shows, or a stalled download, must not leave the
    // radio dead. If it does arrive later, voice starts working then.
    setTimeout(() => { if (state === 'loading') state = 'failed'; }, GIVE_UP);
    try {
      // The microphone first, so the permission question comes straight away.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
      context = new AudioContext();
      recognizer = await makeRecognizer(context.sampleRate);
      const tap = context.createScriptProcessor(4096, 1, 1);
      tap.onaudioprocess = (e) => {
        if (!feeding) return;
        chunks += 1;
        for (const sample of e.inputBuffer.getChannelData(0)) peak = Math.max(peak, Math.abs(sample));
        recognizer.acceptWaveform(e.inputBuffer);
      };
      const silent = context.createGain();
      silent.gain.value = 0; // the pilot must not hear themselves
      context.createMediaStreamSource(stream).connect(tap).connect(silent).connect(context.destination);
      state = 'ready';
    } catch (error) {
      console.warn('Voice radio not available', error.message);
      state = 'failed';
    }
  }

  function listen() {
    clearTimeout(timer);
    context.resume();
    text = '';
    heard = null;
    finishing = false;
    chunks = 0;
    peak = 0;
    answered = false;
    feeding = true;
  }

  // The button was let go: the words arrive a little later, from take().
  function release() {
    timer = setTimeout(() => {
      feeding = false;
      if (!chunks) state = 'failed'; // the microphone is not reaching us: use the button from now on
      finishing = true;
      recognizer.retrieveFinalResult();
      timer = setTimeout(deliver, 4000); // if nothing comes back
    }, TAIL);
  }

  function cancel() {
    clearTimeout(timer);
    feeding = finishing = false;
    heard = null;
  }

  // Headsets only let audio run after a press.
  const unlock = () => { context?.resume(); };

  // What was said, once. null until there is something.
  function take() {
    const said = heard;
    heard = null;
    return said;
  }

  // Why the last press gave no words, for the caption.
  function why() {
    const level = `level ${Math.round(peak * 100)}%`;
    if (peak < SILENT) return `no sound from the microphone, ${level}`;
    if (!answered) return `the speech reader did not answer, ${level}`;
    return `nothing clear heard, ${level}`;
  }

  return { prepare, unlock, listen, release, cancel, take, why, state: () => state };
}

// The Su-27's weapon tones, made here (the real jet's are not the Sidewinder's growl; these are
// stand-ins, not recordings): slow beeps while the picked missile's seeker or the radar has a jet,
// quick high ones when a launch is allowed (ПР).
const TONES = { lock: { pitch: 620, beats: 3 }, launch: { pitch: 980, beats: 9 } };

export function createSu27Tone(context, out, level) {
  const tone = context.createOscillator();
  tone.type = 'triangle';
  const gate = context.createGain(); // swings between silent and full at the beat
  gate.gain.value = 0.5;
  const beat = context.createOscillator();
  beat.type = 'square';
  const depth = context.createGain();
  depth.gain.value = 0.5;
  beat.connect(depth).connect(gate.gain);
  const volume = context.createGain();
  volume.gain.value = 0;
  tone.connect(gate).connect(volume).connect(out);
  tone.start();
  beat.start();

  // kind: 'lock', 'launch' or nothing.
  return (kind) => {
    const now = context.currentTime, t = TONES[kind];
    if (t) {
      tone.frequency.setTargetAtTime(t.pitch, now, 0.01);
      beat.frequency.setTargetAtTime(t.beats, now, 0.01);
    }
    volume.gain.setTargetAtTime(t ? level * 0.3 : 0, now, 0.02);
  };
}

// Times the frames, for the readout: how long the game's own work takes, and the longest wait
// between two frames. A rough guide to what holds the frame rate back.
const WINDOW = 1000; // milliseconds each figure covers

let rate = () => 0;
let since = 0, last = 0, frames = 0, work = 0, longest = 0;
let shown = '';

// Call before the frame loop is set: every frame after is timed.
export function meterFrames(renderer) {
  const set = renderer.setAnimationLoop.bind(renderer);
  rate = () => renderer.xr.getSession()?.frameRate ?? 0;
  renderer.setAnimationLoop = (loop) => set(loop && ((time, frame) => {
    const began = performance.now();
    loop(time, frame);
    count(time, performance.now() - began);
  }));
}

function count(time, took) {
  if (last) longest = Math.max(longest, time - last);
  last = time;
  frames += 1;
  work += took;
  if (time - since < WINDOW) return;
  const hz = Math.round(rate());
  shown = `${hz ? `${hz} HZ  ` : ''}GAME ${(work / frames).toFixed(1)}  MAX ${Math.round(longest)} MS`;
  since = time;
  frames = work = longest = 0;
}

export const frameFigures = () => shown;

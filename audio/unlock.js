// Sound can only start from a press, and browsers differ on which kinds count, so try them all:
// the page's buttons and keys, then the trigger and grip inside VR.
export function unlockSoundOnPress(renderer, sound) {
  for (const type of ['pointerdown', 'pointerup', 'click', 'touchend', 'keydown']) {
    window.addEventListener(type, sound.unlock, true);
  }
  for (const i of [0, 1]) {
    for (const type of ['selectstart', 'selectend', 'squeezestart', 'squeezeend']) {
      renderer.xr.getController(i).addEventListener(type, sound.unlock);
    }
  }
  renderer.xr.addEventListener('sessionend', sound.pause);
}

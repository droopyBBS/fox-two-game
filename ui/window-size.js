// Keeps the picture the size of the desktop window. In VR the headset decides.
export function followWindowSize(renderer, camera, outside) {
  window.addEventListener('resize', () => {
    if (renderer.xr.isPresenting) return;
    outside.resize();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

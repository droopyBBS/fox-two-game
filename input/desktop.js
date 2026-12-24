// Desktop browser testing: keys, dragging the mouse to look around and the wheel to zoom.
// onDrag may take a drag for itself by returning true; canZoom says when the wheel is ours.
const WIDEST = 75, NARROWEST = 20; // field of view, degrees

export function createDesktopInput(camera, renderer, onKey, onDrag, canZoom) {
  const keys = new Set();
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (!e.repeat) onKey(e.code);
  });
  window.addEventListener('wheel', (e) => {
    if (renderer.xr.isPresenting || canZoom?.() === false) return;
    camera.fov = Math.min(WIDEST, Math.max(NARROWEST, camera.fov * (e.deltaY > 0 ? 1.1 : 0.9)));
    camera.updateProjectionMatrix();
  });
  window.addEventListener('pointermove', (e) => {
    if (!(e.buttons & 1) || renderer.xr.isPresenting) return;
    if (onDrag?.(e.movementX, e.movementY)) return;
    const turn = 0.004 * camera.fov / WIDEST; // slower when zoomed in
    camera.rotation.y -= e.movementX * turn;
    camera.rotation.x = Math.min(1.5, Math.max(-1.5, camera.rotation.x - e.movementY * turn));
  });
  return keys;
}

// Anti stick drift: each controller's thumbstick can be stopped from the menu.
// A stopped stick reads as centred: the game ignores its movement. The click (press in) still works.
const stopped = { left: false, right: false };

export const sticks = {
  isStopped: (side) => stopped[side],
  toggle: (side) => { stopped[side] = !stopped[side]; },
};

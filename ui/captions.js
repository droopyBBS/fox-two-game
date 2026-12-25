// "Captions" option: the words of radio calls, shown in the cockpit. Off unless the player turns it
// on from the menu; the choice is remembered.
let on = false;
try { on = localStorage.getItem('captions') === 'on'; } catch { /* storage can be blocked */ }

export const captions = {
  isOn: () => on,
  toggle: () => {
    on = !on;
    try { localStorage.setItem('captions', on ? 'on' : 'off'); } catch { /* not saved */ }
  },
};

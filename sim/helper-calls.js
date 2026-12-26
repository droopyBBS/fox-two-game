// Short helper lines about the radar fight ("ENEMY LAUNCH"). Not in the real jet: they are only shown
// with the "Captions" menu row on (audio/radio-session.js). No graphics code.
import { clock } from './traffic.js';
import { HELPER } from '../config/bvr.js';

let lines = [];    // { text, until }
let shown = null;  // the caption as last handed out: the same object until the words change

export const helper = {
  say(text) {
    lines = [...lines.filter((l) => l.text !== text), { text, until: clock.seconds + HELPER.seconds }].slice(-HELPER.most);
  },
  // As a radio caption (ui/radio-caption.js), or null.
  current() {
    lines = lines.filter((l) => clock.seconds < l.until && clock.seconds >= l.until - HELPER.seconds);
    const text = lines.map((l) => l.text).join('. ');
    if (!text) return (shown = null);
    if (shown?.text !== text) shown = { by: 'help', text };
    return shown;
  },
  clear() { lines = []; shown = null; },
};

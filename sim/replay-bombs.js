// What the crash replay records of your bombs: where each was as it fell, and where and when each
// went off. Read back at any time, in any order. No graphics code.
const SLOTS = 8, MOST_BURSTS = 16;

export function createBombLog(timeline) {
  const slots = []; // { bomb, born, last, track }
  const bursts = []; // { t, at: [n, e, u] }
  const row = new Float64Array(7); // n, e, u, vn, ve, vu, age

  function slotFor(bomb) {
    let slot = slots.find((s) => s.bomb === bomb);
    if (slot) return slot;
    if (slots.length < SLOTS) slots.push(slot = { track: timeline.track({ size: 7 }) });
    else slot = slots.reduce((a, b) => (a.last < b.last ? a : b));
    slot.bomb = bomb;
    slot.born = timeline.now();
    return slot;
  }

  return {
    // After each physics step. falling: the bombs in the air. struck: [[n, e, u]] that went off.
    step(falling, struck) {
      for (const bomb of falling) {
        const slot = slotFor(bomb);
        slot.last = timeline.now();
        for (let j = 0; j < 3; j++) { row[j] = bomb.p[j]; row[3 + j] = bomb.v[j]; }
        row[6] = bomb.age;
        slot.track.write(row);
      }
      for (const at of struck) {
        if (bursts.length >= MOST_BURSTS) bursts.shift();
        bursts.push({ t: timeline.now(), at: [...at] });
      }
    },
    slots: SLOTS,
    // Bomb slot i at time t: [n, e, u, vn, ve, vu, age] (reused), or null.
    read(i, t) {
      const slot = slots[i];
      if (!slot?.bomb || t < slot.born || t > slot.last + 1e-9 || !slot.track.read(t, row)) return null;
      return row;
    },
    bursts: () => bursts,
    // When and where each bomb left the rack: [{ t, at }].
    releases: () => slots.flatMap((s) => (s.bomb && s.track.read(s.born, row) ? [{ t: s.born, at: [row[0], row[1], row[2]] }] : [])),
    reset() {
      for (const s of slots) { s.bomb = null; s.last = 0; }
      bursts.length = 0;
    },
  };
}

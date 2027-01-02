// What a mission scored: the parts done, how well, and the grade. No graphics code.
import { SCORE as S } from '../config/missions.js';

// All of `most` up to `good`, none from `bad`, a straight line between.
const fading = (value, good, bad, most) => Math.round(most * Math.min(1, Math.max(0, (bad - value) / (bad - good))));
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export const gradeFor = (total) => S.grades.find(([, least]) => total >= least)[0];

// flown: took off. down: [shelter 1 destroyed, shelter 2]. home: ended with a landing at home.
// used: bombs dropped. seconds: takeoff to stopped, or null. sink: hardest touchdown, m/s, or null.
// Returns { rows: [{ label, done, points, of }], total, of, grade }. done: null for a skill row.
export function scoreMission({ flown, down, home, used, seconds, sink }) {
  const part = (label, done, of) => ({ label, done, points: done ? of : 0, of });
  const hits = down.filter(Boolean).length;
  const rows = [
    part('Took off', flown, S.takeoff),
    ...down.map((done, i) => part(`Shelter ${i + 1} destroyed`, done, S.shelter)),
    part('Landed at home', home, S.home),
    { label: `Bombs: ${used} dropped, ${hits} shelter${hits === 1 ? '' : 's'}`, done: null, of: S.bombs,
      points: used ? Math.round(S.bombs * Math.min(1, hits / used)) : hits ? S.bombs : 0 },
    { label: seconds === null ? 'Time: not finished' : `Time: ${clock(seconds)}`, done: null, of: S.time,
      points: seconds === null ? 0 : fading(seconds, S.quick, S.slow, S.time) },
    { label: sink === null ? 'Touchdown: none' : `Touchdown: ${Math.round(sink * 196.85)} ft/min`, done: null, of: S.touchdown,
      points: sink === null ? 0 : fading(sink, S.soft, S.hard, S.touchdown) },
  ];
  const total = rows.reduce((sum, row) => sum + row.points, 0);
  return { rows, total, of: rows.reduce((sum, row) => sum + row.of, 0), grade: gradeFor(total) };
}

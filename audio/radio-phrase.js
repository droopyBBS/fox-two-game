// What the pilot has to say on the radio, and working out which request was heard.

// The recognizer only listens for these words, which makes it far more accurate.
export const PHRASES = [
  'this is viper one six requesting takeoff', 'this is viper sixteen requesting takeoff',
  'this is viper one six requesting take off', 'this is viper sixteen requesting take off',
  'this is viper one six requesting landing', 'this is viper sixteen requesting landing',
  'this is viper one six requesting taxi', 'this is viper sixteen requesting taxi',
  // the tanker
  'viper one six to boom three eight requesting refueling', 'viper sixteen to boom three eight requesting refueling',
  'viper sixteen to boom thirty eight requesting refueling', 'boom three eight requesting refueling',
  'boom three eight thanks for the fuel', 'boom thirty eight thanks for the fuel',
  '[unk]',
];

// 'taxi', 'takeoff', 'landing', 'boom', 'thanks' or null. The tower's three need the call sign (at least
// part of it), the word "requesting" and one of them. The tanker: "requesting refueling" with the call
// sign or "boom", or "thanks" with "fuel" or "boom".
export function requestIn(text) {
  const said = ` ${String(text).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ')} `;
  const callSign = / (viper|sixteen|one six) /.test(said);
  if (/ thanks /.test(said) && / (fuel|boom) /.test(said)) return 'thanks';
  if (/ refuell?ing /.test(said) && said.includes(' requesting ') && (callSign || / boom /.test(said))) return 'boom';
  const asked = [['taxi', / taxi /], ['takeoff', / take ?off /], ['landing', / landing /]]
    .filter(([, words]) => words.test(said));
  if (!callSign || !said.includes(' requesting ') || asked.length !== 1) return null;
  return asked[0][0];
}

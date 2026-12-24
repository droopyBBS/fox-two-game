// What the pilot has to say on the radio, and working out which request was heard.

// The recognizer only listens for these words, which makes it far more accurate.
export const PHRASES = [
  'this is viper one six requesting takeoff', 'this is viper sixteen requesting takeoff',
  'this is viper one six requesting take off', 'this is viper sixteen requesting take off',
  'this is viper one six requesting landing', 'this is viper sixteen requesting landing',
  'this is viper one six requesting taxi', 'this is viper sixteen requesting taxi',
  '[unk]',
];

// 'taxi', 'takeoff', 'landing' or null. It needs the call sign (at least part of it), the word
// "requesting" and one of the three requests.
export function requestIn(text) {
  const said = ` ${String(text).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ')} `;
  const callSign = / (viper|sixteen|one six) /.test(said);
  const asked = [['taxi', / taxi /], ['takeoff', / take ?off /], ['landing', / landing /]]
    .filter(([, words]) => words.test(said));
  if (!callSign || !said.includes(' requesting ') || asked.length !== 1) return null;
  return asked[0][0];
}

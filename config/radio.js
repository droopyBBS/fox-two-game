import { LINES } from './tutorial.js';

// What is said on the radio. The clips in audio/atc/ are made from these lines by
// tools/make-radio-clips.ps1, so run that again after changing any words.
export const CALLS = {
  ...LINES, // the instructor, in tutorial.js
  // the pilot
  askTaxi: { by: 'pilot', text: 'Tower, Viper one six, request taxi.' },
  askTakeoff: { by: 'pilot', text: 'Tower, Viper one six, ready for departure, request takeoff.' },
  askLanding: { by: 'pilot', text: 'Tower, Viper one six, inbound, request landing.' },
  // the tower
  sayAgain: { by: 'tower', text: 'Viper one six, Tower, say again your request.' },
  wait: { by: 'tower', text: 'Viper one six, Tower, standby one.' },
  readyWhen: { by: 'tower', text: 'Viper one six, Tower. Radio check. Call when ready for departure.' },
  readyTaxi: { by: 'tower', text: 'Viper one six, Tower. Radio check. Call when ready to taxi.' },
  taxiOk: { by: 'tower', text: 'Viper one six, Tower, taxi to runway three six, hold short.' },
  taxiBack: { by: 'tower', text: 'Viper one six, Tower, taxi to parking.' },
  takeoffOk: { by: 'tower', text: 'Viper one six, Tower, wind calm, runway three six, cleared for takeoff.' },
  unable: { by: 'tower', text: 'Viper one six, unable. Complete your start checklist first.' },
  hold: { by: 'tower', text: 'Viper one six, hold position. You are not cleared.' },
  departed: { by: 'tower', text: 'Viper one six, Tower, airborne. Frequency change approved. Call when inbound.' },
  rogue: { by: 'tower', text: 'Viper one six, you departed without clearance.' },
  land36: { by: 'tower', text: 'Viper one six, Tower, wind calm, runway three six, cleared to land.' },
  land18: { by: 'tower', text: 'Viper one six, Tower, wind calm, runway one eight, cleared to land.' },
  gear: { by: 'tower', text: 'Viper one six, check gear down.' },
  standby: { by: 'tower', text: 'Viper one six, Tower, standby. Call again closer to the field.' },
  intentions: { by: 'tower', text: 'Viper one six, Tower, say intentions.' },
  goAround: { by: 'tower', text: 'Viper one six, go around! You are not cleared to land.' },
  unclearedLanding: { by: 'tower', text: 'Viper one six, you landed without clearance. We will discuss this later.' },
  welcome: { by: 'tower', text: 'Viper one six, Tower, welcome back.' },
};

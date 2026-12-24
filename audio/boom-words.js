// The boom operator's sentences with numbers in them: the caption, and the clips to chain to
// say it (config/radio.js). No sound code.
const digits = (text) => [...text].map((d) => `n${d}`);

const say = (text, ...clips) => ({ by: 'boom', text, clips });

// degrees: the tanker's heading. feet: its altitude.
export function headingCall(degrees, feet) {
  const heading = String(((Math.round(degrees) % 360) + 360) % 360 || 360).padStart(3, '0');
  const altitude = Math.round(feet / 500) * 500;
  const thousands = Math.floor(altitude / 1000), hundreds = (altitude % 1000) / 100;
  return say(`Viper one six, this is Boom 38. Set heading to ${heading} and altitude ${altitude.toLocaleString('en-US')}.`,
    'boomHeading', ...digits(heading), 'boomAltitude', ...digits(String(thousands)), 'nThousand',
    ...(hundreds ? [`n${hundreds}`, 'nHundred'] : []));
}

export function speedCall(knots) {
  const speed = String(Math.round(knots));
  return say(`Viper one six, set speed to ${speed}.`, 'boomSpeed', ...digits(speed));
}

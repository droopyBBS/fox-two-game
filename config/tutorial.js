// Every line the instructor says, shown on the lesson card and spoken. The clips in audio/atc/
// are made from these by tools/make-radio-clips.ps1, so run that again after changing words.
const coach = (text) => ({ by: 'coach', text });

export const LINES = {
  // Lesson 1: fly and land
  flyWelcome: coach('Flying lesson. You are already in the air. Let go of the stick and the jet levels itself.'),
  flyThrottle: coach('Grip the throttle with your left hand and push it forward.'),
  flyBrake: coach('Pull the throttle back a little. Then press X to open the speed brake.'),
  flyBrakeOff: coach('Press X again to close the speed brake.'),
  flyRight: coach('Grip the stick with your right hand and tilt it right, to bank.'),
  flyLevel: coach('Now let go of the stick. Watch the wings come level.'),
  flyLeft: coach('Tilt the stick left, to bank the other way.'),
  flyClimb: coach('Tilt the stick back, gently, and climb.'),
  flyGear: coach('Slow below 300 knots, then grip the gear handle to put the wheels down.'),
  flyLand: coach('Now landing. The runway is ahead. Ease the throttle back so you sink gently, and keep your nose on the runway. Just before touching, pull back a little.'),
  flyStop: coach('You are down. Throttle all the way back, and pull the left thumbstick back to brake.'),
  flyDone: coach('Lesson complete. Well done.'),
  // Lesson 2: start up and take off
  upMain: coach('Start up lesson. Grip with nothing in your hand to point a finger. On the left panel, touch the main power switch once, to battery.'),
  upTest: coach('On the test panel, at the back of the left console beside your hip, hold your finger on the flight control test switch.'),
  upRelease: coach('Now let go of the test switch.'),
  upMainOn: coach('Touch the main power switch again, to main power.'),
  upEpu: coach('Touch the E P U lights to check they are out.'),
  upJfs: coach('Touch the J F S switch to start the engine turning.'),
  upIdle: coach('Wait for 20 percent R P M. Then hold the throttle and pull the trigger, to idle.'),
  upSec: coach('Touch the S E C caution light, on the caution panel, on the right below the fuel gauge.'),
  upEngine: coach('When the engine warning goes out, touch it. It is on the left.'),
  upJfsOut: coach('Touch the J F S run light once it is out.'),
  upGauges: coach('At 70 percent, touch the engine instruments to check them.'),
  upDisplays: coach('Switch on the screens. M F D and U F C at the back of the right panel, the helmet switch on the left, below the gear handle, and the wheel under the heads up display.'),
  upCanopy: coach('Close the canopy with the lever on the left wall.'),
  upTaxi: coach('Hold the right thumbstick and say, request taxi.'),
  upRoll: coach('Push the throttle up a little and taxi to the runway. Steer with the left thumbstick. Pull it back to brake.'),
  upClear: coach('On the runway, facing along it, hold the right thumbstick and say, request takeoff.'),
  upGo: coach('Throttle fully forward. Near 150 knots, tilt the stick back gently.'),
  upGearUp: coach('Grip the gear handle to raise the wheels.'),
  upDone: coach('Lesson complete. You are flying.'),
};

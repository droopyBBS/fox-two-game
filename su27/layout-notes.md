# Su-27S cockpit: what the drawing is based on

Sources: cockpit photos on Wikimedia Commons (a walk-round of a Su-27: panel, stick, HUD, right
console, top view; a museum airframe for the footwell), the DC Designs manual's consoles, the DCS Su-27 flight manual (pictures of the panel,
instruments and HUD), the DC Designs Su-27 manual, and fragments of the Su-27SK flight manual (РЛЭ)
found online. Positions in metres are estimates read from pictures (`config/su27-layout.js`).

## Sure (seen in photos)

- Turquoise panels, black instruments with white lettering in Russian.
- Top row of the panel: angle of attack / G, airspeed, attitude indicator, climb, tachometer.
  Second row: radio altimeter, barometric altimeter, HSI, two exhaust gas temperature gauges, fuel
  tapes far right. Flap / gear picture and clock lower left. Gear handle on the lower left.
- One display top right with a brightness knob below it; weapons panel top left; HUD control box
  under the HUD; warning lamp strip with an aeroplane outline; radar warning receiver lower right.
- Twin red ejection loops, the grey-blue stick head on a black knurled grip, the toggle rows and
  keypads of the right console, the red canopy jettison handle.

## From the flight manual fragments

Start order: generator switches, both batteries, converters, systems power switches (not OPS or
IFF); lamp test; start panel switch to ЗАПУСК; throttle to idle; ЗАПУСК ЛЕВ / ПРАВ (starter out by
52-54% RPM or 50 s); idle gas temperature at most 460 C; then OPS and IFF, fuel pump button
(green lamp), hydraulics, dampers. Start controls are on the right, throttles and autopilot left.

## From memory or guessed

- Exactly where each switch sits on the two consoles; the lamp test and pump button positions.
- The canopy handle on the right sill.
- How many switches: the two converters are left out and the whole systems power row is one switch.
- The HUD's sizes and where each symbol sits to the millimetre.
- The HSI's distance and course windows, the head-down display's navigation picture.
- Mirror shapes (their reflection is painted: it does not show what is really behind).
- The left console and left wall (the photos show them least), the footwell's ducts and wiring, the
  deck behind the seat.

## Drawing files

Front panel: `front-panel.js`, `panel-detail.js` (rings, screws, knobs, flanks), `dials.js`,
`glareshield-panels.js`, `hud-frame.js`. Consoles and walls: `consoles.js`, `console-left.js`,
`console-right.js`, `walls.js`, `hardware.js`, on their own 2048 x 2048 picture (`atlas.js`).
Structure: `interior.js`, `tub.js` (footwell, bulkheads, deck), `mirrors.js`, `seat.js`.

## The game's own additions or stand-ins

- Angle of attack and G on the HUD (the real route picture has neither): `SU27_HUD.alphaAndG` in
  `config/su27-systems.js` turns them off.
- Short pitch rungs on the HUD beside the real horizon line.
- The knee checklist card and the pilot (shared with the other jets), the small frame rate strip.
- English warning and message captions on the HUD.

## Sensors and weapons (part 3; modes and symbols after the DCS Su-27S manual)

- Works: the radar picture on the display (top-down, only with ГЛАВ ВКЛ up), its range buttons (the
  two arrows left of the display: not where the real jet has them), the combat HUD (scan dots, lock,
  launch ranges, ПР), the helmet sight for the R-73 (ШЛЕМ), the GSh-30-1 in the right wing root,
  R-73, R-27R, R-27ET, and the ten stations' lamps on the weapons panel.
- Stand-ins: ГЛАВ ВКЛ also switches the HUD and radar to combat (the real jet picks the mode apart
  from it), the weapon is picked with the game's weapon button, a missile leaves at once (the real one
  wants the trigger held about a second), the seeker tones are made up, R-27 guidance is the game's
  proportional one, station and pylon positions and all flight numbers of the missiles are estimates.
- Absent: the infra-red search and laser ranger (the glass ball ahead of the canopy is looks only),
  track-while-scan (СНП), vertical scan, boresight and Fi0 modes, jamming, radar warning.

## Drawn but not working, or absent

Radar warning receiver (SPO-15), autopilot buttons, fuel and weapon selector panels, the weapons
panel apart from ГЛАВ ВКЛ and its lamps, navigation and radio keypads, canopy jettison, parking brake
lever, standby compass.
Absent: drag parachute, flap and nose wheel steering controls.

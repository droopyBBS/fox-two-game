# F/A-18C cockpit: layout specification for the builders

Numbers live in `game/config/f18-layout.js` (`F18_LAYOUT`). This file says what every panel looks like.
Coordinates: pilot's eye = origin, forward -Z, right +X, up +Y, metres. "Face" = the flat main panel at **z = -0.715**.
Console top = **y -0.729** (`-0.529 - COCKPIT.seatDrop`); a toggle tip is at y -0.707. The canopy opening is x +-0.42 (inside
of the walls), z -2.2 .. +1.9.

## How sure each fact is (read this first)

| Source | Used for | Sure? |
|---|---|---|
| DCS F/A-18C Early Access Guide (public PDF, text read) | which panel each control is on (battery on the RIGHT console ELEC panel; APU + ENG CRANK on the LEFT console; FCS RESET on the LEFT console FCS panel next to the rudder trim knob; gear handle "wheel-shaped, lower left of the main panel" on the left vertical panel; canopy control switch along the RIGHT wall; MPCD knob top-centre; HUD control panel contents; left/right warning light names; IFEI rows RPM, TEMP, FF, NOZ, OIL; stick and throttle button lists) | high (90%) |
| Same guide, but only as a list | the order and exact spot of items INSIDE a console or panel | medium to low (50-60%): the guide names panels but gives no drawings I could read |
| Public figures: DDI and MPCD are 5 x 5 in (a forum measurement says 4.75 x 4.6 in of picture) | display active size 0.127 m | medium |
| My own memory | the radar page on the RIGHT DDI, OSB 11/12 as range arrows, page symbols | medium (60-75%) |
| Estimates | every size not given above (bezels, UFC, IFEI, standby dials, panel depths), all Z values of things standing proud | low: treat as design, not fact |

Nothing here was seen on a headset.

## Main instrument panel (rebuilt 2026-12-21 from photos)

Checked against photos of real F/A-18A/C front panels on Wikimedia Commons ("F-18 IMG 6180.jpg",
"F-18 IMG 6183.jpg", "F-18D vorderes Cockpit.jpg", "FA-18A cockpit.jpg"). The arrangement follows them;
sizes are squeezed to fit under the game's glareshield and between its HUD and ramps (estimates).

| Where | What | File |
|---|---|---|
| Top, left and right of the keypad | left DDI (stores page) and right DDI (radar) | ddu.js, page-stores.js, page-radar.js |
| Top centre | up-front control: keypad, five option buttons, five stacked windows | ufc.js |
| Under it | HUD control panel | hud-panel.js |
| Bottom centre | MPCD (compass page) | ddu.js, page-hsi.js |
| Under the left DDI | IFEI: engine window, buttons, fuel and time windows | ifei.js |
| Under the right DDI | standby attitude and radar warning scope; airspeed, altimeter, climb | standby.js, standby-live.js, rwr-scope.js |
| Outboard | fire and master caution, master arm, jettison and gear lights, IR cool, spin | side-columns.js |
| Hood | wrapped ends, GO/NO GO box, standby compass, striped canopy jettison handle | coaming.js |

Buttons are numbered the Hornet way: 1-5 up the left side, 6-10 along the top, 11-15 down the right,
16-20 along the bottom. The radar range arrows are OSB 11 and 12 (from memory, not from the photos).
The page symbols are from memory and simplified. Still not like the real one: no mirrors, the
glareshield is flatter and plainer, and the side consoles and angled panels were not re-checked.

## Left vertical panel (the angled panel at the lower left, the F-16's left ramp, `COCKPIT.ramp`)

Panel x -0.41..-0.17. Position inside it = (along x, up the slope), measured from its centre (-0.29, mid-slope); the panel
is 0.24 wide and 0.241 long. Reuse the same angle (56 degrees from upright).

| Item | Local (x, up) | Game |
|---|---|---|
| Landing gear handle (wheel-shaped knob, red light in it, DOWN LOCK REL button) | (0.055, 0.06), knob stands 0.05 off the panel | **gear** = (-0.235, -0.592, -0.622), plate (-0.235, -0.634, -0.650); same code as `gear-lever.js`, no change needed |
| FLAP switch (AUTO / HALF / FULL) | (-0.02, 0.06) | drawn |
| LAUNCH BAR switch | (-0.07, 0.06) | drawn |
| LDG/TAXI LIGHT switch, ANTI-SKID switch, ARRESTOR HOOK BYPASS switch (FIELD/CARRIER) | (-0.07, 0.01), (-0.02, 0.01), (0.03, 0.01) | drawn |
| Selective jettison knob (L FUS MSL, SAFE, R FUS MSL, RACK/LCHR, STORES) with JETT button | (0.075, -0.04) | drawn |
| Emergency/parking brake handle (T pull) | (-0.085, -0.075) | drawn |
| Brake accumulator pressure gauge (round 0.04, redline under 2000 psi) | (-0.03, -0.075) | drawn |
| Canopy jettison handle (yellow/black striped, on the left sill just behind the main panel) | not on the panel: at (-0.40, -0.33, -0.62) | drawn only |

The positions inside the panel are the guide's list laid out by me (confidence low).

## Right vertical panel (right ramp, mirror of the above, centre x +0.29)

| Item | Local (x, up) | Game |
|---|---|---|
| Arresting hook handle with HOOK light | (-0.06, 0.06) | drawn |
| Wing fold handle (FOLD / HOLD / SPREAD) | (0.05, 0.06) | drawn |
| Radar altimeter (round, 0-5000 ft, with push-to-test) | (-0.05, -0.01) | drawn |
| Hydraulic pressure indicator (twin needle) | (0.05, -0.01) | drawn |
| Right warning/caution/advisory block, 3 x 3 yellow lights, cell 0.026 x 0.016: APU ACC, FUEL LO, BATT SW / L GEN, R GEN, FCS HOT / FCSES, GEN TIE, CK SEAT (grid order is mine) | centre (0.03, -0.05) | **genLights** = L GEN + R GEN pair at (0.324, -0.692, -0.556), `tap: 'gens'` |
| OBOGS flow indicator | (-0.05, -0.07) | drawn |

## Left console (top at y -0.729, x -0.43..-0.214, z -0.57..+0.23)

Order from the front (z -0.57) to the back, confidence on the order about 55%; the side of the jet each control is on is certain.

| Zone | Box (x, z) | Contents | Game |
|---|---|---|---|
| Forward row: EXTERIOR LIGHTS panel | -0.43..-0.34 / -0.57..-0.43 | EXT LIGHTS master, POSITION knob, FORMATION knob, STROBE switch (OFF/BRT/DIM) | drawn |
| Forward row: **APU and ENG CRANK panel** | -0.335..-0.265 / -0.57..-0.43 | APU switch (ON/OFF) at (-0.318, -0.50); ENGINE CRANK switch (L / OFF / R) at (-0.283, -0.50); green APU READY light beside the APU switch at (-0.318, -0.46) | **apu**, **engCrank**, **apuReady** |
| Forward row: FIRE TEST switch (TEST A / OFF / TEST B, spring return) and GROUND POWER panel | -0.26..-0.214 / -0.57..-0.43 | fire test switch; external power group switches | drawn |
| Throttle quadrant | slot x -0.345 +-0.02, z -0.405..-0.175 | two throttles side by side (game: one lever, draw two grips close together, left one at x -0.355 and right one at -0.335, or the F-16 lever with a twin housing); OFF gate behind idle; finger lifts; afterburner detent; the grips carry: speed brake switch, comm switch, CAGE/UNCAGE button, throttle designator controller (hat), antenna elevation wheel, RAID/FLIR FOV button, ATC engage button, dispense switch, exterior lights switch | **throttle** at (-0.345, -0.63, -0.29), travel 0.14 as before. Stay clear of x -0.395..-0.29 |
| Inboard strip, FCS panel | -0.285..-0.215 / -0.42..-0.30 | rudder trim knob with TAKEOFF TRIM button in its middle at (-0.268, -0.36), **FCS RESET** button at (-0.232, -0.36) | **fcsReset** |
| Inboard strip, VOLUME panel | -0.285..-0.215 / -0.28..-0.14 | eight volume knobs (WPN, RWR, TCN, ...) | drawn |
| Aft part: COMM panel | -0.43..-0.214 / -0.12..+0.20 | COMM 1 and COMM 2 radio panels (channel knobs, function selectors), ICS, OXYGEN (OBOGS) ON/OFF and flow dial in the back corner | drawn |
| Left wall | x -0.42 | circuit breaker panel behind the seat (FCS ch 1 and 2, speed brake, launch bar), large red countermeasures dispense button at the front of the console edge | drawn |

## Right console (x +0.214..+0.43)

| Zone | Box (x, z) | Contents | Game |
|---|---|---|---|
| Front row, SENSOR panel | 0.215..0.29 / -0.57..-0.43 | RADAR knob (OFF/STBY/OPR/EMCON), INS knob (OFF/CV/GND/NAV/IFA/GYRO/GB/TEST), FLIR/LASER switches | drawn |
| Front row, **ELEC panel** | 0.295..0.41 / -0.57..-0.43 | row at z -0.49: L GEN (x 0.315, NORM/OFF), **BATT (x 0.352, OFF/ON/ORIDE)**, R GEN (x 0.39, NORM/OFF); the battery voltmeter (round 0.03) at (0.352, -0.545) | **battery** at (0.352, -0.707, -0.49); generators drawn |
| ECS panel | 0.215..0.41 / -0.42..-0.30 | bleed air select (BOTH/L OFF/R OFF/OFF/AUG), engine anti-ice, pitot heater (ON/AUTO), cabin pressure and temperature knobs | drawn |
| Interior lighting panel | 0.215..0.41 / -0.28..-0.12 | CONSOLES, INST PNL, FLOOD, CHART knobs, LT TEST switch, WARN/CAUT knob, MODE switch (NVG/NITE/DAY) | drawn |
| Aft | 0.215..0.43 / -0.10..+0.23 | armrest block (as the old one), the seat's ARMED/SAFE handle on the seat side | drawn |
| Right wall | x 0.42 | **CANOPY control switch** (OPEN/HOLD/CLOSE) at (0.405, -0.60, -0.14); FCS BIT switch; circuit breakers (arrestor hook, gear, FCS ch 3 and 4) on the wall behind the seat | **canopy** (`wall: true`) |

## Stick and seat

- **Centre stick** at (0, -0.70, -0.34): the existing `createStick()` grip works unchanged (its pivot sits 0.065 below `stick.y`, grip
  top 0.125 above). Real part: a straight stick between the knees, fixed to the floor; draw the boot, then a **long slim shaft down
  to the floor (y about -1.1)** under the boot. Real grip buttons (guide): trigger, weapon-release button (red), pitch/roll trim hat,
  sensor control switch (4-way), weapon select switch, undesignate/nose-wheel steering button, a paddle switch under the grip.
  Remove the F-16 stick plate in `consoles.js`; the right console now has a free armrest area.
- The pilot's knees are at x +-0.16 and the stick at x 0 with 0.046 boot radius: they clear. **The eject handle** (`HANDLE_AT`,
  x 0, y about -0.87, z -0.4) is the real seat's loop between the legs: the stick shaft passes about 0.06 m in front of it, so keep
  the shaft slim. I did not touch `config/ejection.js`.
- Seat: Martin-Baker NACES style, head box with parachute pack behind the head, side rails, ARMED/SAFE handle on its right side.
  Keep `buildSeat` and the existing `chairDrop` numbers.

## Canopy, windscreen, sides (unchanged geometry, details to add)

The real windscreen has a single central frame member and a forward canopy bow; the canopy is one bubble hinged at the rear.
The numbers in `f18/cockpit-numbers.js` (CANOPY, COAMING) already fit; only add: rear-view mirrors are not on a Hornet C
(skip), a standby compass on the right arch, and the canopy jettison handle (above).

## IFEI engine lines (the five live gauges)

RPM, TEMP, FF, NOZ, OIL, top to bottom in the IFEI's left window, the one simulated engine shown in both
the L and R columns. Positions: `F18_LAYOUT.screens.gauges`.

## What is interactive (ids the game knows)

switches: battery, apu, engCrank, fcsReset, lddu, rddu, mpcd, ufc, hud, canopy.
indicators: apuReady, genLights, engLights, gauges, gear, throttle, stick, leftMfd, rightMfd, keypad, centre, rangeUp, rangeDown.
All positions are in `config/f18-layout.js`; a `wall: true` switch (canopy) is now on the RIGHT wall, but `cockpit/canopy-lever.js`
is written for the left wall (its stem points the left-wall way): mirror it. All other drawing is cosmetic.

## Not obvious, builders must know

1. The ramp (left and right vertical panels) is the F-16's, kept so the gear code and the console fronts still fit. It is a 56-degree
   slope, nearly a floor: draw things lying on it, not standing like on a wall.
2. Eye-level: nothing may stand in the HUD cone (x +-0.15, y -0.25..-0.05 up to z -0.7) or hide the radar picture on the right DDU.
3. The old live objects (F-16 start switch levers, JFS, MAIN PWR, EPU lights, FLCS lights) do not exist in this layout; the lead
   must stop `start-switches.js` drawing them at the F-16's places.
4. Two sets of numbers are the lead's to finish: `ui/radar.js`'s inner buttons (it expects the radar picture to have its own
   range-button positions), and `hudGlass` which I left byte for byte the same.

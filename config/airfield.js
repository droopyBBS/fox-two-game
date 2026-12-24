// The hangars and taxiway, used by both the drawing and the physics. Metres north and east of
// the runway start (the runway runs north from -150, 23 either side). No graphics code.

// Four hangars in a row east of the runway, doors facing west onto the apron.
export const HANGAR = {
  north: [0, 34, 68, 102], // the middle of each
  front: 125,              // metres east: the door
  depth: 24,
  width: 24,
  door: 20,                // opening
  height: 9,
  wall: 1,                 // thickness
};

// Which hangar holds the player's jet (the others are empty), and where it stands, nose out.
const HOME = 1;
export const PARKING = { north: HANGAR.north[HOME], east: HANGAR.front + 12, heading: 270 };

// Pavement as [south, north, west, east].
export const PAVEMENT = [
  [-130, 114, 75, 93],   // taxiway beside the runway
  [-130, -112, 23, 75],  // turn-off to the start of the runway
  [-12, 114, 93, 125],   // apron in front of the hangars
  ...HANGAR.north.map((n) => [n - 12, n + 12, 125, 149]), // hangar floors
];

// Yellow lines to follow, in the same form.
const line = (south, north, west, east) => [south, north, west, east];
export const LINES = [
  line(-121.2, HANGAR.north[3], 83.8, 84.2),          // along the taxiway
  line(-121.2, -120.8, 23, 84),                       // to the runway
  ...HANGAR.north.map((n) => line(n - 0.2, n + 0.2, 84, HANGAR.front + 12)), // into each hangar
  // Hold short: the edge of the runway.
  line(-129, -113, 33, 33.5),
  line(-129, -113, 34.5, 35),
];

// Every solid part of every hangar, as boxes: [south, north, west, east, bottom, top].
export const BOXES = HANGAR.north.flatMap((middle) => {
  const { front, depth, width, door, height, wall } = HANGAR;
  const south = middle - width / 2, north = middle + width / 2, back = front + depth;
  return [
    [south, north, back - wall, back, 0, height],                 // back wall
    [south, south + wall, front, back, 0, height],                // side walls
    [north - wall, north, front, back, 0, height],
    [south, middle - door / 2, front, front + wall, 0, height],   // beside the door
    [middle + door / 2, north, front, front + wall, 0, height],
    [south, north, front, back, height, height + wall],           // roof
  ];
});

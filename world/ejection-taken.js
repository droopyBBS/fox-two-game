// The canopy, t seconds after the handle: it tumbles away up and behind.
export function throwHood(hood, home, t) {
  hood.position.set(home.x, home.y + 30 * t * t + 2 * t, home.z + 25 * t * t);
  hood.visible = t < 1.4;
}

// What an ejection takes from the cockpit: its pilot and its canopy. Remembered when the handle is
// pulled, because the jet can be changed before the restart and the cockpit is then another one.
export function takeCockpit(cockpit) {
  const { pilot, hood: { group: hood } } = cockpit.userData;
  const home = hood.position.clone();
  return {
    pilot, hood, home,
    restore() {
      hood.position.copy(home);
      hood.visible = true;
      pilot.loose = false;
      pilot.group.add(pilot.armsGroup);
      pilot.armsGroup.position.set(0, 0, 0);
      pilot.group.visible = true;
    },
  };
}

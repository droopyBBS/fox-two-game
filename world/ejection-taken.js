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

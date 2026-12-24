// Block digits for the hangar numbers, as rectangles [left, right, bottom, top]
// in a space 3 wide and 5 high.
const TOP = [0, 3, 4, 5], MIDDLE = [0, 3, 2, 3], BOTTOM = [0, 3, 0, 1];

export const DIGITS = {
  1: [[1, 2, 1, 5], [0, 1, 3.5, 4.5], BOTTOM],
  2: [TOP, [2, 3, 3, 4], MIDDLE, [0, 1, 1, 2], BOTTOM],
  3: [TOP, [2, 3, 3, 4], MIDDLE, [2, 3, 1, 2], BOTTOM],
  4: [[0, 1, 3, 5], [2, 3, 3, 5], MIDDLE, [2, 3, 0, 2]],
};

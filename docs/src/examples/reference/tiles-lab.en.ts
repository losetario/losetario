import { fromLab, LAB_LAYOUT, LAB_LETTER } from "losetario/tiles";

// Carcassonne Lab numbers its tiles from 1 to 24 and turns in quarter turns.
// Both tables start at 0: type 15 is at position 15 - 1.
export default {
  "fromLab(15, 1)": fromLab(15, 1),
  "fromLab(25, 0)": fromLab(25, 0),
  "LAB_LETTER[15 - 1]": LAB_LETTER[15 - 1],
  "LAB_LAYOUT[15 - 1]": LAB_LAYOUT[15 - 1],
};

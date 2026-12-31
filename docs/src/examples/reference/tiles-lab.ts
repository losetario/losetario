import { fromLab, LAB_LAYOUT, LAB_LETTER } from "losetario/tiles";

// Carcassonne Lab numera sus losetas del 1 al 24 y gira en cuartos de vuelta.
// Las dos tablas empiezan en 0: el tipo 15 está en la posición 15 - 1.
export default {
  "fromLab(15, 1)": fromLab(15, 1),
  "fromLab(25, 0)": fromLab(25, 0),
  "LAB_LETTER[15 - 1]": LAB_LETTER[15 - 1],
  "LAB_LAYOUT[15 - 1]": LAB_LAYOUT[15 - 1],
};

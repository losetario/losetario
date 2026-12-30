import { drawnAt, elementAt, labelAt, shapeOf, type Cls } from "losetario/spots";

// Qué hay en tres puntos de la D sin girar: arriba, al medio y abajo.
const points = [
  [50, 10],
  [50, 50],
  [50, 90],
] as const;

const kind: Cls | null = drawnAt("D", 0, 50, 10);

export default {
  labelAt: points.map(([x, y]) => labelAt("D", 0, x, y)),
  elementAt: points.map(([x, y]) => elementAt("D", 0, x, y)),
  drawnAt: points.map(([x, y]) => drawnAt("D", 0, x, y)),
  kind,
  "labelAt con NaN": labelAt("D", 0, Number.NaN, 10),
  "shapeOf('D', 'R1')": shapeOf("D", "R1"),
  "shapeOf('D', 'C9')": shapeOf("D", "C9"),
};

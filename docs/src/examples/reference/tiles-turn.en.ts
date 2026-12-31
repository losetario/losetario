import { layoutOf, rotateEdges, tileById, toTurn, TURNS, type Turn } from "losetario/tiles";

// A turn that comes from outside (a URL, a subtraction) goes through toTurn.
const turn: Turn = toTurn("90");

export default {
  TURNS,
  "toTurn(-90)": toTurn(-90),
  "toTurn(450)": toTurn(450),
  "toTurn('90')": turn,
  "toTurn(88)": toTurn(88),
  "toTurn('abc')": toTurn("abc"),
  // The sides of tile D turned 90°: north, east, south, west.
  edges: rotateEdges(tileById("D").edges, turn),
  // The 5 × 5 grid of tile D turned 90°, row by row, from north to south.
  layout: layoutOf("D", turn).map((row) => row.join(" ")),
};

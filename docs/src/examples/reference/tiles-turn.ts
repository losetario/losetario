import { layoutOf, rotateEdges, tileById, toTurn, TURNS, type Turn } from "losetario/tiles";

// Un giro que llega de afuera (una URL, una resta) pasa por toTurn.
const turn: Turn = toTurn("90");

export default {
  TURNS,
  "toTurn(-90)": toTurn(-90),
  "toTurn(450)": toTurn(450),
  "toTurn('90')": turn,
  "toTurn(88)": toTurn(88),
  "toTurn('abc')": toTurn("abc"),
  // Los lados de la D girada 90°: norte, este, sur, oeste.
  edges: rotateEdges(tileById("D").edges, turn),
  // La grilla 5 × 5 de la D girada 90°, fila por fila, de norte a sur.
  layout: layoutOf("D", turn).map((row) => row.join(" ")),
};

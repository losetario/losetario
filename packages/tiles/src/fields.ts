import { TilesError } from "./errors";
import { outline, type Pt } from "./paths";
import { GATE as GATE_AT, isTileId, layoutOf, noTile, ROADS as R, type TileId } from "./tiles";

// La forma de cada campo dentro de una loseta, sin girar, en 100×100. Sirve
// para pintar el campo de un granjero (TileArt, `tints`).
//
// El pasto se parte por el eje del camino, con su misma curva: el camino se
// dibuja encima y tapa la costura. Con cortes rectos, un camino sinuoso deja
// asomar el color del campo vecino a su otro lado.
//
//     corte recto                    corte por el camino
//   ┌───────────────┐              ┌───────────────┐
//   │▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒│              │▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒│
//   │▒▒▒▒▒▒╭═══╮▒▒▒▒│ ← se cuela   │▒▒▒▒▒▒╭═══╮▒▒▒▒│
//   │══════╯░░░╰════│              │══════╯▒▒▒╰════│
//   │░░░░░░░░░░░░░░░│              │░░░░░░░░░░░░░░░│
//   └───────────────┘              └───────────────┘
//
// Lo que tape la ciudad no se ve, así que por dentro de ella el corte sigue derecho.

const NW: Pt = [0, 0];
const NE: Pt = [100, 0];
const SE: Pt = [100, 100];
const SW: Pt = [0, 100];
const N: Pt = [50, 0];
const E: Pt = [100, 50];
const S: Pt = [50, 100];
const W: Pt = [0, 50];

const WHOLE = outline(NW, NE, SE, SW);

/** Un campo: la celda de la grilla 5×5 que dice cuál es, y su contorno. */
type Region = { cell: [row: number, column: number]; path: string };

/** El codo entre el este y el sur: el rincón que encierra, y todo lo demás. */
const bendES = (road: string): Region[] => [
  { cell: [4, 1], path: outline(NW, NE, E, road, SW) },
  { cell: [4, 4], path: outline(E, road, SE) },
];
/** Lo mismo entre el oeste y el sur. */
const bendWS = (road: string): Region[] => [
  { cell: [1, 4], path: outline(NW, NE, SE, S, road) },
  { cell: [4, 0], path: outline(W, road, SW) },
];
/** Tres caminos que se juntan (en el centro, o en (50, 55) en la L): el campo de arriba y los dos de abajo. */
const tee = (west: string, east: string, south: string): Region[] => [
  { cell: [1, 2], path: outline(NW, NE, E, east, west) },
  { cell: [4, 0], path: outline(W, west, south, SW) },
  { cell: [4, 4], path: outline(E, east, south, SE) },
];
/** Ciudad de lado a lado (F y G): un campo arriba y otro abajo; la ciudad tapa el corte. */
const BANDS: Region[] = [
  { cell: [0, 2], path: outline(NW, NE, E, W) },
  { cell: [4, 2], path: outline(W, E, SE, SW) },
];
/** La puerta de la ciudad (S y T): el camino sube hasta ella y de ahí el corte sigue derecho, bajo la ciudad. */
const GATE: Region[] = [
  { cell: [4, 1], path: outline(NW, N, [GATE_AT[0], GATE_AT[1]], R.gate, SW) },
  { cell: [4, 3], path: outline(N, NE, SE, S, R.gate) },
];

/** Losetas con más de un campo. En las demás, el único campo es todo el pasto. */
const SPLIT: Partial<Record<TileId, Region[]>> = {
  D: [
    { cell: [1, 2], path: outline(NW, NE, E, R.WE) },
    { cell: [4, 2], path: outline(W, R.WE, SE, SW) },
  ],
  F: BANDS,
  G: BANDS,
  J: bendES(R.ES),
  K: bendWS(R.WSc),
  L: tee(R.lowW, R.lowE, R.lowS),
  O: bendES(R.ESt),
  P: bendES(R.ESt),
  S: GATE,
  T: GATE,
  U: [
    { cell: [4, 1], path: outline(NW, N, R.NS, SW) },
    { cell: [4, 3], path: outline(N, NE, SE, S, R.NS) },
  ],
  V: bendWS(R.WS),
  W: tee(R.toW, R.toE, R.toS),
  X: [
    { cell: [0, 0], path: outline(NW, N, R.toN, R.toW) },
    { cell: [0, 4], path: outline(N, NE, E, R.toE, R.toN) },
    { cell: [4, 0], path: outline(W, R.toW, R.toS, SW) },
    { cell: [4, 4], path: outline(E, R.toE, R.toS, SE) },
  ],
};

/** El contorno del campo `label` ("F3") en la loseta sin girar. TileArt lo gira con ella. */
export function fieldPath(tile: TileId, label: string): string {
  if (!isTileId(tile)) throw noTile(tile);
  const regions = SPLIT[tile];
  if (!regions) return WHOLE;
  const grid = layoutOf(tile, 0);
  const region = regions.find(({ cell: [row, column] }) => grid[row][column] === label);
  if (!region) throw new TilesError("unknown-field", `Tile ${tile} has no field ${String(label)}.`);
  return region.path;
}

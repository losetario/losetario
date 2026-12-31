// La partida, sin dibujo: qué loseta va en qué casilla y qué ficha se puso.
//
//   bolsa de 71 losetas ──► saca una ──► casillas donde calza ──► elige una ──► jugada
//        (barajada)                      (lados iguales a los
//                                         de sus vecinas)
//
// Esto NO es losetario: es el estado que tu aplicación ya tiene (tu motor de
// reglas, tu servidor, una partida guardada). Aquí va una versión mínima para
// que el ejemplo se sostenga solo. Calza los lados y reparte fichas, pero no
// cuenta puntos ni sabe de quién es una ciudad.
//
// De losetario usa solo datos: los lados de cada loseta (`edges`), cuántas
// copias trae (`count`), el giro (`rotateEdges`) y qué lugares tienen ancla.
import { BASE_TILES, tileById, rotateEdges, layoutOf, anchorOf, TURNS, type BaseTile, type TileId, type Turn } from "losetario";

/** Una jugada: la loseta, su giro, su casilla, quién jugó y dónde dejó una ficha. */
export type Move = {
  id: TileId;
  turn: Turn;
  x: number;
  y: number;
  /** El jugador, desde 0. La loseta inicial no es de nadie: -1. */
  player: number;
  /** La etiqueta del lugar con ficha ("C2", "R1", "F3", "M1"), o null. */
  figure: string | null;
};

export const PLAYERS = 2;
export const FIGURES_EACH = 7;

/** La loseta con que parte toda partida, en el centro y sin girar. */
const START: Move = { id: "D", turn: 0, x: 0, y: 0, player: -1, figure: null };

/** Un azar que se repite: la misma semilla da la misma partida. */
function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** La bolsa: cada loseta tantas veces como dice `count`, menos la inicial, barajada. */
export function shuffledBag(random: () => number): TileId[] {
  const bag = BASE_TILES.flatMap((t) => Array<TileId>(t.count).fill(t.id));
  bag.splice(bag.indexOf(START.id), 1);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

const key = (x: number, y: number) => `${x},${y}`;

// Las cuatro vecinas, en el orden de `edges`: norte, este, sur, oeste.
// `facing` es el lado de la vecina que mira hacia acá: el opuesto.
const NEIGHBOURS = [
  { dx: 0, dy: -1, facing: 2 },
  { dx: 1, dy: 0, facing: 3 },
  { dx: 0, dy: 1, facing: 0 },
  { dx: -1, dy: 0, facing: 1 },
] as const;

/**
 * Cuántas vecinas toca la loseta en esa casilla, o 0 si no se puede poner:
 * la casilla está ocupada, no toca a nadie o algún lado no calza.
 */
export function touching(board: ReadonlyMap<string, Move>, tile: BaseTile, turn: Turn, x: number, y: number): number {
  if (board.has(key(x, y))) return 0;
  const edges = rotateEdges(tile.edges, turn);
  let count = 0;
  for (const [side, { dx, dy, facing }] of NEIGHBOURS.entries()) {
    const neighbour = board.get(key(x + dx, y + dy));
    if (!neighbour) continue;
    const theirs = rotateEdges(tileById(neighbour.id).edges, neighbour.turn);
    if (theirs[facing] !== edges[side]) return 0;
    count++;
  }
  return count;
}

/** Todas las casillas y giros donde la loseta calza, con cuántas vecinas toca. */
export function placesFor(board: ReadonlyMap<string, Move>, tile: BaseTile): { turn: Turn; x: number; y: number; touches: number }[] {
  const open = new Map<string, [number, number]>();
  for (const placed of board.values())
    for (const { dx, dy } of NEIGHBOURS) {
      const [x, y] = [placed.x + dx, placed.y + dy];
      if (!board.has(key(x, y))) open.set(key(x, y), [x, y]);
    }
  const places = [];
  for (const [x, y] of open.values())
    for (const turn of TURNS) {
      const touches = touching(board, tile, turn, x, y);
      if (touches > 0) places.push({ turn, x, y, touches });
    }
  return places;
}

/** Los lugares de la loseta donde cabe una ficha: los que tienen ancla. */
export function figurePlaces(id: TileId, turn: Turn): string[] {
  return [...new Set(layoutOf(id, turn).flat())].filter((label) => anchorOf(id, turn, label) !== null).sort();
}

/**
 * Juega la bolsa entera y devuelve las jugadas en orden. La primera es la
 * loseta inicial. Una loseta que no calza en ninguna parte se descarta.
 */
export function simulate(seed: number): Move[] {
  const random = randomFrom(seed);
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  const board = new Map<string, Move>([[key(START.x, START.y), START]]);
  const moves: Move[] = [START];
  const figuresLeft = Array<number>(PLAYERS).fill(FIGURES_EACH);
  let player = 0;

  for (const id of shuffledBag(random)) {
    const places = placesFor(board, tileById(id));
    if (places.length === 0) continue;

    // Prefiere la casilla que más vecinas toca y, entre esas, la más cercana
    // al centro: así el tablero queda compacto, como en una mesa.
    const worth = (p: { x: number; y: number; touches: number }) => p.touches * 4 - Math.max(Math.abs(p.x), Math.abs(p.y));
    const best = Math.max(...places.map(worth));
    const place = pick(places.filter((p) => worth(p) === best));

    // Una ficha en una de cada cinco jugadas, si al jugador le quedan.
    let figure: string | null = null;
    if (figuresLeft[player] > 0 && random() < 1 / 5) {
      figure = pick(figurePlaces(id, place.turn));
      figuresLeft[player]--;
    }

    const move: Move = { id, turn: place.turn, x: place.x, y: place.y, player, figure };
    board.set(key(move.x, move.y), move);
    moves.push(move);
    player = (player + 1) % PLAYERS;
  }
  return moves;
}

/** El rectángulo de casillas que ocupa una lista de jugadas. */
export function boundsOf(moves: readonly Move[]): { minX: number; minY: number; columns: number; rows: number } {
  const xs = moves.map((m) => m.x);
  const ys = moves.map((m) => m.y);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  return { minX, minY, columns: Math.max(...xs) - minX + 1, rows: Math.max(...ys) - minY + 1 };
}

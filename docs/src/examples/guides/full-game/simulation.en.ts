// The game, without drawing: which tile goes in which cell and which figure was placed.
//
//   bag of 71 tiles ──► draw one ──► cells where it fits ──► pick one ──► move
//    (shuffled)                      (sides equal to
//                                     its neighbours')
//
// This is NOT losetario: it is the state your application already has (your
// rules engine, your server, a saved game). Here is a minimal version so the
// example stands on its own. It matches sides and hands out figures, but it
// does not score points or know who owns a city.
//
// From losetario it uses only data: each tile's sides (`edges`), how many
// copies it has (`count`), the turn (`rotateEdges`) and which places have an anchor.
import { BASE_TILES, tileById, rotateEdges, layoutOf, anchorOf, TURNS, type BaseTile, type TileId, type Turn } from "losetario";

/** A move: the tile, its turn, its cell, who played and where they left a figure. */
export type Move = {
  id: TileId;
  turn: Turn;
  x: number;
  y: number;
  /** The player, from 0. The starting tile belongs to nobody: -1. */
  player: number;
  /** The label of the place with a figure ("C2", "R1", "F3", "M1"), or null. */
  figure: string | null;
};

export const PLAYERS = 2;
export const FIGURES_EACH = 7;

/** The tile every game starts with, in the centre and unturned. */
const START: Move = { id: "D", turn: 0, x: 0, y: 0, player: -1, figure: null };

/** A chance that repeats: the same seed gives the same game. */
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

/** The bag: each tile as many times as `count` says, minus the starting one, shuffled. */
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

// The four neighbours, in the order of `edges`: north, east, south, west.
// `facing` is the neighbour's side that looks this way: the opposite one.
const NEIGHBOURS = [
  { dx: 0, dy: -1, facing: 2 },
  { dx: 1, dy: 0, facing: 3 },
  { dx: 0, dy: 1, facing: 0 },
  { dx: -1, dy: 0, facing: 1 },
] as const;

/**
 * How many neighbours the tile touches in that cell, or 0 if it cannot go there:
 * the cell is taken, it touches nobody or some side does not match.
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

/** Every cell and turn where the tile fits, with how many neighbours it touches. */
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

/** The places on the tile where a figure fits: the ones with an anchor. */
export function figurePlaces(id: TileId, turn: Turn): string[] {
  return [...new Set(layoutOf(id, turn).flat())].filter((label) => anchorOf(id, turn, label) !== null).sort();
}

/**
 * Plays the whole bag and returns the moves in order. The first one is the
 * starting tile. A tile that fits nowhere is discarded.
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

    // Prefer the cell that touches the most neighbours and, among those, the one
    // closest to the centre: that keeps the board compact, as on a table.
    const worth = (p: { x: number; y: number; touches: number }) => p.touches * 4 - Math.max(Math.abs(p.x), Math.abs(p.y));
    const best = Math.max(...places.map(worth));
    const place = pick(places.filter((p) => worth(p) === best));

    // A figure on one move in five, if the player has any left.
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

/** The rectangle of cells a list of moves takes. */
export function boundsOf(moves: readonly Move[]): { minX: number; minY: number; columns: number; rows: number } {
  const xs = moves.map((m) => m.x);
  const ys = moves.map((m) => m.y);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  return { minX, minY, columns: Math.max(...xs) - minX + 1, rows: Math.max(...ys) - minY + 1 };
}

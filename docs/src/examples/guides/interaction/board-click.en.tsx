"use client";
// A board where you pick with a click: which cell and what is at that point.
//
//   click pixel ──► board units ──► cell (column, row)
//                               └──► point inside the tile (0–100)
//                                     └──► elementAt ──► "R1", "C2"…
//
// What you pick is highlighted whole with shapeOf: the outline of that city,
// that road or that field inside its tile.
//
// elementAt looks at the ground. If the click lands on something built (a house,
// a tower, the square of a crossroads), drawnAt answers "block" and the text says so.
import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { TileArt, tileById, elementAt, drawnAt, shapeOf, cssVariables, DAY, type TileId, type Turn } from "losetario";

// Row by row: [letter, clockwise turn]. Each side matches its neighbour.
const BOARD: [TileId, Turn][][] = [
  [["W", 90], ["H", 180], ["V", 180]],
  [["X", 270], ["L", 0], ["J", 90]],
];
const COLUMNS = BOARD[0].length;
const ROWS = BOARD.length;
const CELL_PX = 96;
/** Room for the edge shadow, which sticks out 3 units to the right and 4 downwards. */
const SHADOW = 4;
const WIDTH = COLUMNS * 100 + SHADOW;
const HEIGHT = ROWS * 100 + SHADOW;

type Pick = { column: number; row: number; label: string | null; built: boolean };

/**
 * Turns a point on the screen into a cell and a point inside its tile.
 * Gives null if the point falls outside the cells, in the shadow margin.
 */
export function boardPoint(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }) {
  const x = ((clientX - box.left) / box.width) * WIDTH;
  const y = ((clientY - box.top) / box.height) * HEIGHT;
  const column = Math.floor(x / 100);
  const row = Math.floor(y / 100);
  if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return null;
  return { column, row, x: x - column * 100, y: y - row * 100 };
}

const NAMES: Record<string, string> = { C: "a city", R: "a road", F: "a field", M: "a monastery" };

// What is at a point of a cell: the ground element and whether something is built on top.
const lookAt = (id: TileId, turn: Turn, x: number, y: number) => ({ label: elementAt(id, turn, x, y), built: drawnAt(id, turn, x, y) === "block" });

export default function BoardClick() {
  const [pick, setPick] = useState<Pick | null>(null);

  function onClick(event: MouseEvent<SVGSVGElement>) {
    const point = boardPoint(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    if (!point) return setPick(null);
    const [id, turn] = BOARD[point.row][point.column];
    setPick({ column: point.column, row: point.row, ...lookAt(id, turn, point.x, point.y) });
  }

  // With the keyboard there is no point: Enter or Space pick the centre of the cell.
  function onKey(event: KeyboardEvent<SVGGElement>, column: number, row: number) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    const [id, turn] = BOARD[row][column];
    setPick({ column, row, ...lookAt(id, turn, 50, 50) });
  }

  const picked = pick && BOARD[pick.row][pick.column];
  // shapeOf gives the outline with the tile unturned: the transform adds the turn.
  const shape = pick?.label && picked ? shapeOf(picked[0], pick.label) : null;

  return (
    <div>
      <style>{`.elegir { ${cssVariables(DAY)} cursor: pointer; max-width: 100%; height: auto; }`}</style>
      <svg className="elegir" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={(WIDTH * CELL_PX) / 100} height={(HEIGHT * CELL_PX) / 100} onClick={onClick} role="group" aria-label="Board of six tiles. Pick one to see what is there.">
        {BOARD.map((row, y) =>
          row.map(([id, turn], x) => (
            <g key={`${x}-${y}`} transform={`translate(${x * 100} ${y * 100})`} role="button" tabIndex={0} aria-label={`Cell (${x + 1}, ${y + 1}): tile ${id} turned ${turn}°`} onKeyDown={(event) => onKey(event, x, y)}>
              <TileArt t={tileById(id)} turn={turn} uid={`elegir-${x}-${y}`} />
            </g>
          )),
        )}
        {pick && picked && (
          <g transform={`translate(${pick.column * 100} ${pick.row * 100})`} pointerEvents="none">
            {shape && <path d={shape} transform={`rotate(${picked[1]} 50 50)`} fill="#1e3a5f" fillOpacity={0.5} />}
            <rect x={2} y={2} width={96} height={96} rx={8} fill="none" stroke="#1e3a5f" strokeWidth={4} />
          </g>
        )}
      </svg>
      <p role="status">
        {pick && picked
          ? `Cell (${pick.column + 1}, ${pick.row + 1}): tile ${picked[0]} turned ${picked[1]}°. ${pick.built ? "On something built. Under it there is" : "There is"} ${pick.label ? `${NAMES[pick.label[0]]} (${pick.label})` : "something without a label"}${pick.built ? "" : " there"}.`
          : "Click a tile, or reach it with Tab and press Enter."}
      </p>
    </div>
  );
}

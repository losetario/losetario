// A board of 4 × 3 tiles in a single <svg>.
//
//   ┌─────┬─────┬─────┬─────┐   each cell is 100 × 100 units, the same
//   │ W   │ H   │ V   │ P   │   space TileArt takes: moving each tile
//   ├─────┼─────┼─────┼─────┤   with a <g transform> is enough
//   │ X   │ L   │ J   │ D   │
//   ├─────┼─────┼─────┼─────┤   neighbouring sides match: city with city,
//   │ U   │ A   │ K   │ O   │   road with road, field with field
//   └─────┴─────┴─────┴─────┘
//
// TileArt and not TileSvg: here there is a single <svg>, the board's.
import { TileArt, tileById, detailFor, cssVariables, DAY, type TileId, type Turn } from "losetario";

/** The size each cell is SEEN at on screen, in pixels. */
const CELL_PX = 48;

/** Room for the edge shadow, which sticks out 3 units to the right and 4 downwards. */
const SHADOW = 4;

// Row by row: [letter, clockwise turn].
export const BOARD: [TileId, Turn][][] = [
  [["W", 90], ["H", 180], ["V", 180], ["P", 90]],
  [["X", 270], ["L", 0], ["J", 90], ["D", 270]],
  [["U", 180], ["A", 180], ["K", 180], ["O", 180]],
];

export default function Board() {
  const rows = BOARD.length;
  const columns = BOARD[0].length;
  const width = columns * 100 + SHADOW;
  const height = rows * 100 + SHADOW;
  return (
    <>
      {/* "mesa" is a class of yours: any name works, it only has to wrap the tiles. */}
      <style>{`.mesa { ${cssVariables(DAY)} }`}</style>
      <svg
        className="mesa"
        viewBox={`0 0 ${width} ${height}`}
        width={(width * CELL_PX) / 100}
        height={(height * CELL_PX) / 100}
        role="img"
        aria-label="Board of 4 by 3 tiles joined by roads and cities"
      >
        {BOARD.flatMap((row, y) =>
          row.map(([id, turn], x) => (
            <g key={`${x}-${y}`} transform={`translate(${x * 100} ${y * 100})`}>
              {/* One uid per cell: it comes from its position, so it never repeats. */}
              <TileArt t={tileById(id)} turn={turn} uid={`mesa-${x}-${y}`} detail={detailFor(CELL_PX)} />
            </g>
          )),
        )}
      </svg>
    </>
  );
}

import { TileArt, detailFor } from "losetario/TileArt";
import { tileById, type TileId, type Turn } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// Three tiles in a single <svg>, as on a board.
// Each tile is 100 units; on screen, 64 px.
const PX = 64;
// Room for the edge shadow, which sticks out 3 units to the right and 4 downwards.
const SHADOW = 4;
const WIDTH = 3 * 100 + SHADOW;
const HEIGHT = 100 + SHADOW;
const ROW: { id: TileId; turn: Turn }[] = [
  { id: "D", turn: 0 },
  { id: "U", turn: 90 },
  { id: "D", turn: 180 },
];

export default function Board() {
  return (
    <div className="ref-tablero">
      <style>{`.ref-tablero { ${cssVariables(DAY)} }`}</style>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={(PX * WIDTH) / 100} height={(PX * HEIGHT) / 100} role="img" aria-label="Three tiles joined by a road from west to east">
        {ROW.map(({ id, turn }, i) => (
          <g key={i} transform={`translate(${i * 100} 0)`}>
            <TileArt t={tileById(id)} turn={turn} uid={`tablero-${i}`} detail={detailFor(PX)} />
          </g>
        ))}
      </svg>
    </div>
  );
}

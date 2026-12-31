// Tiles that come from Carcassonne Lab, drawn with losetario.
//
// Lab numbers its tiles from 1 to 24 and stores the turn in quarter turns.
// fromLab translates both into a losetario letter and turn:
//
//   fromLab(14, 1) ──► { id: "L", turn: 90 }
//   fromLab(25, 0) ──► null   (Lab has no type 25)
import { TileArt, tileById, fromLab, detailFor, cssVariables, DAY } from "losetario";

// [Lab type, quarter turns], as they would arrive from a saved game.
const PLAYED: [number, number][] = [
  [15, 0],
  [16, 1],
  [14, 1],
  [25, 0],
];

const CELL_PX = 80;
// Room for the edge shadow, which sticks out 3 units to the right and 4 downwards.
const SHADOW = 4;

export default function FromLab() {
  // Whatever is not a Lab tile is skipped instead of breaking the drawing.
  const tiles = PLAYED.map(([type, quarters]) => fromLab(type, quarters)).filter((tile) => tile !== null);
  return (
    <>
      <style>{`.desde-lab { ${cssVariables(DAY)} }`}</style>
      <svg className="desde-lab" viewBox={`0 0 ${tiles.length * 100 + SHADOW} ${100 + SHADOW}`} width={((tiles.length * 100 + SHADOW) * CELL_PX) / 100} height={((100 + SHADOW) * CELL_PX) / 100} role="img" aria-label={`Tiles read from Carcassonne Lab: ${tiles.map(({ id, turn }) => `${id} at ${turn}°`).join(", ")}`}>
        {tiles.map(({ id, turn }, i) => (
          <g key={i} transform={`translate(${i * 100} 0)`}>
            <TileArt t={tileById(id)} turn={turn} uid={`lab-${i}`} detail={detailFor(CELL_PX)} />
          </g>
        ))}
      </svg>
      <ul>
        {PLAYED.map(([type, quarters]) => {
          const tile = fromLab(type, quarters);
          return (
            <li key={`${type}-${quarters}`}>
              <code>fromLab({type}, {quarters})</code>: {tile ? `${tile.id} at ${tile.turn}°` : "not a Lab tile"}
            </li>
          );
        })}
      </ul>
    </>
  );
}

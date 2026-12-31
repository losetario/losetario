import { TileArt, detailFor } from "losetario/TileArt";
import { tileById, type TileId, type Turn } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// Tres losetas en un solo <svg>, como en un tablero.
// Cada loseta mide 100 unidades; en pantalla, 64 px.
const PX = 64;
// El aire para la sombra del canto, que se sale 3 unidades a la derecha y 4 hacia abajo.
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
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={(PX * WIDTH) / 100} height={(PX * HEIGHT) / 100} role="img" aria-label="Tres losetas unidas por un camino de oeste a este">
        {ROW.map(({ id, turn }, i) => (
          <g key={i} transform={`translate(${i * 100} 0)`}>
            <TileArt t={tileById(id)} turn={turn} uid={`tablero-${i}`} detail={detailFor(PX)} />
          </g>
        ))}
      </svg>
    </div>
  );
}

// Un tablero de 4 × 3 losetas en un solo <svg>.
//
//   ┌─────┬─────┬─────┬─────┐   cada casilla mide 100 × 100 unidades, lo
//   │ W   │ H   │ V   │ P   │   mismo que ocupa TileArt: basta correr cada
//   ├─────┼─────┼─────┼─────┤   loseta con un <g transform>
//   │ X   │ L   │ J   │ D   │
//   ├─────┼─────┼─────┼─────┤   los lados vecinos calzan: ciudad con ciudad,
//   │ U   │ A   │ K   │ O   │   camino con camino, campo con campo
//   └─────┴─────┴─────┴─────┘
//
// TileArt y no TileSvg: aquí hay un solo <svg>, el del tablero.
import { TileArt, tileById, detailFor, cssVariables, DAY, type TileId, type Turn } from "losetario";

/** El tamaño con que se VE cada casilla en pantalla, en píxeles. */
const CELL_PX = 48;

// Fila por fila: [letra, giro horario].
export const BOARD: [TileId, Turn][][] = [
  [["W", 90], ["H", 180], ["V", 180], ["P", 90]],
  [["X", 270], ["L", 0], ["J", 90], ["D", 270]],
  [["U", 180], ["A", 180], ["K", 180], ["O", 180]],
];

export default function Board() {
  const rows = BOARD.length;
  const columns = BOARD[0].length;
  return (
    <>
      <style>{`.mesa { ${cssVariables(DAY)} }`}</style>
      <svg
        className="mesa"
        viewBox={`0 0 ${columns * 100} ${rows * 100}`}
        width={columns * CELL_PX}
        height={rows * CELL_PX}
        role="img"
        aria-label="Tablero de 4 por 3 losetas unidas por caminos y ciudades"
      >
        {BOARD.flatMap((row, y) =>
          row.map(([id, turn], x) => (
            <g key={`${x}-${y}`} transform={`translate(${x * 100} ${y * 100})`}>
              {/* Un uid por casilla: sale de su posición, así nunca se repite. */}
              <TileArt t={tileById(id)} turn={turn} uid={`mesa-${x}-${y}`} detail={detailFor(CELL_PX)} />
            </g>
          )),
        )}
      </svg>
    </>
  );
}

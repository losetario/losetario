"use client";
// Un tablero donde se elige con un clic: qué casilla y qué hay en ese punto.
//
//   píxel del clic ──► unidades del tablero ──► casilla (columna, fila)
//                                           └──► punto dentro de la loseta (0–100)
//                                                 └──► elementAt ──► "R1", "C2"…
//
// Lo elegido se resalta entero con shapeOf: la silueta de esa ciudad, ese
// camino o ese campo dentro de su loseta.
//
// elementAt mira el suelo. Si el clic cae sobre algo construido (una casa, una
// torre, la plaza de un cruce), drawnAt responde "block" y el texto lo avisa.
import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { TileArt, tileById, elementAt, drawnAt, shapeOf, cssVariables, DAY, type TileId, type Turn } from "losetario";

// Fila por fila: [letra, giro horario]. Cada lado calza con su vecino.
const BOARD: [TileId, Turn][][] = [
  [["W", 90], ["H", 180], ["V", 180]],
  [["X", 270], ["L", 0], ["J", 90]],
];
const COLUMNS = BOARD[0].length;
const ROWS = BOARD.length;
const CELL_PX = 96;
/** El aire para la sombra del canto, que se sale 3 unidades a la derecha y 4 hacia abajo. */
const SHADOW = 4;
const WIDTH = COLUMNS * 100 + SHADOW;
const HEIGHT = ROWS * 100 + SHADOW;

type Pick = { column: number; row: number; label: string | null; built: boolean };

/**
 * Pasa un punto de la pantalla a una casilla y a un punto dentro de su loseta.
 * Da null si el punto cae fuera de las casillas, en el margen de la sombra.
 */
export function boardPoint(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }) {
  const x = ((clientX - box.left) / box.width) * WIDTH;
  const y = ((clientY - box.top) / box.height) * HEIGHT;
  const column = Math.floor(x / 100);
  const row = Math.floor(y / 100);
  if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return null;
  return { column, row, x: x - column * 100, y: y - row * 100 };
}

const NAMES: Record<string, string> = { C: "una ciudad", R: "un camino", F: "un campo", M: "un monasterio" };

// Qué hay en un punto de una casilla: el elemento del suelo y si encima hay algo construido.
const lookAt = (id: TileId, turn: Turn, x: number, y: number) => ({ label: elementAt(id, turn, x, y), built: drawnAt(id, turn, x, y) === "block" });

export default function BoardClick() {
  const [pick, setPick] = useState<Pick | null>(null);

  function onClick(event: MouseEvent<SVGSVGElement>) {
    const point = boardPoint(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    if (!point) return setPick(null);
    const [id, turn] = BOARD[point.row][point.column];
    setPick({ column: point.column, row: point.row, ...lookAt(id, turn, point.x, point.y) });
  }

  // Con el teclado no hay punto: Enter o Espacio eligen el centro de la casilla.
  function onKey(event: KeyboardEvent<SVGGElement>, column: number, row: number) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    const [id, turn] = BOARD[row][column];
    setPick({ column, row, ...lookAt(id, turn, 50, 50) });
  }

  const picked = pick && BOARD[pick.row][pick.column];
  // shapeOf da la silueta con la loseta sin girar: el giro se lo pone el transform.
  const shape = pick?.label && picked ? shapeOf(picked[0], pick.label) : null;

  return (
    <div>
      <style>{`.elegir { ${cssVariables(DAY)} cursor: pointer; max-width: 100%; height: auto; }`}</style>
      <svg className="elegir" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={(WIDTH * CELL_PX) / 100} height={(HEIGHT * CELL_PX) / 100} onClick={onClick} role="group" aria-label="Tablero de seis losetas. Elige una para saber qué hay ahí.">
        {BOARD.map((row, y) =>
          row.map(([id, turn], x) => (
            <g key={`${x}-${y}`} transform={`translate(${x * 100} ${y * 100})`} role="button" tabIndex={0} aria-label={`Casilla (${x + 1}, ${y + 1}): loseta ${id} girada ${turn}°`} onKeyDown={(event) => onKey(event, x, y)}>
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
          ? `Casilla (${pick.column + 1}, ${pick.row + 1}): loseta ${picked[0]} girada ${picked[1]}°. ${pick.built ? "Sobre algo construido. Debajo hay" : "Ahí hay"} ${pick.label ? `${NAMES[pick.label[0]]} (${pick.label})` : "algo sin etiqueta"}.`
          : "Haz clic en una loseta, o llega a ella con Tab y aprieta Enter."}
      </p>
    </div>
  );
}

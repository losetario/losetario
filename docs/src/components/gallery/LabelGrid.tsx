// La grilla 5×5 de etiquetas, sobre el dibujo de la loseta.
//
// Es la grilla con que se cuentan los puntos (layoutOf): cada celda dice a
// qué elemento pertenece. No calza con el dibujo, porque la muralla es curva
// y la grilla es cuadrada. Por eso se ve encima, celda por celda:
//
//   ┌────┬────┬────┬────┬────┐
//   │ C2 │ C2 │ C2 │ C2 │ C2 │   cada celda mide 20 unidades
//   ├────┼────┼────┼────┼────┤   de las 100 de la loseta
//   │ F3 │ F3 │ F3 │ F3 │ F3 │
//   └────┴────┴────┴────┴────┘
//
// Va decorativa (aria-hidden): la leyenda de la figura dice qué se ve.
import { detailFor, layoutOf, TileArt, tileById, type TileId, type Turn } from "losetario";
import { uid as nextUid } from "../../lib/uid";

export type LabelGridProps = { id: TileId; turn?: Turn; size?: number };

const CELL = 20;

export default function LabelGrid({ id, turn = 0, size = 240 }: LabelGridProps) {
  const grid = layoutOf(id, turn);
  return (
    <svg viewBox="-4 -4 112 112" width={size} height={size} className="tile-glyph galeria-grilla" aria-hidden="true">
      <TileArt t={tileById(id)} turn={turn} uid={nextUid(`g${id}`)} detail={detailFor((size * 100) / 112)} />
      {grid.map((row, r) =>
        row.map((label, c) => (
          <g key={`${r}-${c}`} data-label={label}>
            <rect className="galeria-grilla-celda" x={c * CELL} y={r * CELL} width={CELL} height={CELL} />
            <text className="galeria-grilla-texto" x={c * CELL + CELL / 2} y={r * CELL + CELL / 2}>
              {label}
            </text>
          </g>
        )),
      )}
    </svg>
  );
}

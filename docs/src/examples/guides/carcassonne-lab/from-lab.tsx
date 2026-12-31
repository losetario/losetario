// Losetas que vienen de Carcassonne Lab, dibujadas con losetario.
//
// Lab numera sus losetas del 1 al 24 y guarda el giro en cuartos de vuelta.
// fromLab traduce las dos cosas a una letra y un giro de losetario:
//
//   fromLab(14, 1) ──► { id: "L", turn: 90 }
//   fromLab(25, 0) ──► null   (Lab no tiene el tipo 25)
import { TileArt, tileById, fromLab, detailFor, cssVariables, DAY } from "losetario";

// [tipo de Lab, cuartos de vuelta], como llegarían de una partida guardada.
const PLAYED: [number, number][] = [
  [15, 0],
  [16, 1],
  [14, 1],
  [25, 0],
];

const CELL_PX = 80;
// El aire para la sombra del canto, que se sale 3 unidades a la derecha y 4 hacia abajo.
const SHADOW = 4;

export default function FromLab() {
  // Lo que no es una loseta de Lab se salta en vez de romper el dibujo.
  const tiles = PLAYED.map(([type, quarters]) => fromLab(type, quarters)).filter((tile) => tile !== null);
  return (
    <>
      <style>{`.desde-lab { ${cssVariables(DAY)} }`}</style>
      <svg className="desde-lab" viewBox={`0 0 ${tiles.length * 100 + SHADOW} ${100 + SHADOW}`} width={((tiles.length * 100 + SHADOW) * CELL_PX) / 100} height={((100 + SHADOW) * CELL_PX) / 100} role="img" aria-label={`Losetas leídas de Carcassonne Lab: ${tiles.map(({ id, turn }) => `${id} a ${turn}°`).join(", ")}`}>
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
              <code>fromLab({type}, {quarters})</code>: {tile ? `${tile.id} a ${tile.turn}°` : "no es una loseta de Lab"}
            </li>
          );
        })}
      </ul>
    </>
  );
}

// Qué hay en cuatro puntos de la loseta D, según las tres preguntas.
//
//   labelAt    la grilla 5×5 con que se cuentan los puntos: celdas cuadradas
//   elementAt  el elemento que se ve dibujado ahí, con sus curvas
//   drawnAt    qué clase de cosa se ve: city, road, field o block
//
// Cerca de la muralla, la grilla y el dibujo pueden no coincidir.
import { TileArt, tileById, labelAt, elementAt, drawnAt, cssVariables, DAY } from "losetario";

// Puntos en unidades de la loseta: x e y van de 0 a 100, y hacia abajo.
const POINTS: [number, number][] = [
  [50, 10],
  [50, 22],
  [50, 42],
  [50, 90],
];

export default function Probe() {
  return (
    <>
      <style>{`.sonda { ${cssVariables(DAY)} }`}</style>
      <svg className="sonda" viewBox="-4 -4 112 112" width={200} height={200} role="img" aria-label="Ciudad al norte, camino de este a oeste, con cuatro puntos numerados">
        <TileArt t={tileById("D")} uid="sonda-d" />
        {POINTS.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={3.2} fill="#201b12" stroke="#f7efdf" strokeWidth={0.8} />
            <text x={x + 5} y={y + 2.2} fontSize={7} fill="#201b12" stroke="#f7efdf" strokeWidth={1.6} paintOrder="stroke">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <table>
        <thead>
          <tr>
            <th>Punto</th>
            <th>labelAt</th>
            <th>elementAt</th>
            <th>drawnAt</th>
          </tr>
        </thead>
        <tbody>
          {POINTS.map(([x, y], i) => (
            <tr key={i}>
              <td>
                {i + 1} ({x}, {y})
              </td>
              <td>
                <code>{labelAt("D", 0, x, y)}</code>
              </td>
              <td>
                <code>{elementAt("D", 0, x, y)}</code>
              </td>
              <td>
                <code>{drawnAt("D", 0, x, y)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

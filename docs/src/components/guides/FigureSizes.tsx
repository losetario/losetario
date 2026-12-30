// La tabla de medidas de la caja de una ficha, leída de la librería.
//
// Una fila por tamaño, de FIGURE_SIZE.min a FIGURE_SIZE.max, de 2 en 2, con lo
// que mide la caja (figureSpan) en unidades de la loseta (de 0 a 100).
import { FIGURE_SIZE, figureSpan } from "losetario";

const round = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export default function FigureSizes() {
  const sizes: number[] = [];
  for (let size = FIGURE_SIZE.min; size <= FIGURE_SIZE.max; size += 2) sizes.push(size);
  return (
    <table>
      <thead>
        <tr>
          <th>Tamaño</th>
          <th>De pie (ancho × alto)</th>
          <th>Acostada (ancho × alto)</th>
        </tr>
      </thead>
      <tbody>
        {sizes.map((size) => {
          const [sw, sh] = figureSpan(size, "standing");
          const [lw, lh] = figureSpan(size, "lying");
          return (
            <tr key={size}>
              <td className="lamina-mono">{size}</td>
              <td className="lamina-mono">
                {round(sw)} × {round(sh)}
              </td>
              <td className="lamina-mono">
                {round(lw)} × {round(lh)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

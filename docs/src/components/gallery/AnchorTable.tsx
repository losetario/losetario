// La tabla de anclas de una loseta sin girar: etiqueta, clase, x, y.
//
// Las cifras salen de anchorOf al construir el sitio, en unidades de la
// loseta (de 0 a 100, con el origen arriba a la izquierda).
import type { TileId } from "losetario";
import { anchorRows } from "./gallery";

export default function AnchorTable({ id }: { id: TileId }) {
  const rows = anchorRows(id);
  return (
    <table className="galeria-anclas">
      <caption>Las anclas de la {id} a 0°, en unidades de la loseta (de 0 a 100).</caption>
      <thead>
        <tr>
          <th scope="col">Etiqueta</th>
          <th scope="col">Clase</th>
          <th scope="col">x</th>
          <th scope="col">y</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">
              <code>{row.label}</code>
            </th>
            <td>{row.cls}</td>
            <td>
              <code>{row.x}</code>
            </td>
            <td>
              <code>{row.y}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

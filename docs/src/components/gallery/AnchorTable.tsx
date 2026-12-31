// La tabla de anclas de una loseta sin girar: etiqueta, clase, x, y.
//
// Las cifras salen de anchorOf al construir el sitio, en unidades de la
// loseta (de 0 a 100, con el origen arriba a la izquierda).
//
// Con lang="en" la leyenda, los encabezados y la clase salen en inglés.
import type { TileId } from "losetario";
import type { Lang } from "../../lib/describe";
import { anchorRows } from "./gallery";

const WORDS: Record<Lang, { label: string; cls: string }> = {
  es: { label: "Etiqueta", cls: "Clase" },
  en: { label: "Label", cls: "Class" },
};

export default function AnchorTable({ id, lang = "es" }: { id: TileId; lang?: Lang }) {
  const rows = anchorRows(id, lang);
  const w = WORDS[lang];
  return (
    <table className="galeria-anclas">
      <caption>
        {lang === "en" ? <>The anchors of tile {id} at 0°, in tile units (0 to 100).</> : <>Las anclas de la {id} a 0°, en unidades de la loseta (de 0 a 100).</>}
      </caption>
      <thead>
        <tr>
          <th scope="col">{w.label}</th>
          <th scope="col">{w.cls}</th>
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

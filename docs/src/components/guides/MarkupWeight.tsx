// Cuánto pesa el marcado de un tablero en cada detalle, medido al construir
// la página. No hay ningún número escrito a mano: se dibuja y se cuenta.
//
//   las 96 combinaciones (24 losetas × 4 giros) ──► renderToStaticMarkup
//        en full, mini y micro                    ──► bytes y bytes con gzip
//
// Es la misma cuenta que haría un servidor que manda el SVG en el HTML.
import { gzipSync } from "node:zlib";
import { renderToStaticMarkup } from "react-dom/server";
import { BASE_TILES, TileArt, TURNS, type TileDetail } from "losetario";

const DETAILS: readonly TileDetail[] = ["full", "mini", "micro"];

/** El marcado de las 96 losetas-giro en un detalle, como un solo <svg>. */
function boardMarkup(detail: TileDetail): string {
  let i = 0;
  const cells = BASE_TILES.flatMap((t) =>
    TURNS.map((turn) => {
      const x = (i % 12) * 100;
      const y = Math.floor(i / 12) * 100;
      i += 1;
      return (
        <g key={`${t.id}-${turn}`} transform={`translate(${x} ${y})`}>
          <TileArt t={t} turn={turn} uid={`peso-${t.id}-${turn}`} detail={detail} />
        </g>
      );
    }),
  );
  return renderToStaticMarkup(<svg viewBox="0 0 1200 800">{cells}</svg>);
}

const kb = (bytes: number) => (bytes / 1000).toLocaleString("es-CL", { maximumFractionDigits: 1 });

export function measure() {
  return DETAILS.map((detail) => {
    const markup = boardMarkup(detail);
    const bytes = Buffer.byteLength(markup);
    return { detail, bytes, gzip: gzipSync(markup, { level: 9 }).length, perTile: bytes / (BASE_TILES.length * TURNS.length) };
  });
}

export default function MarkupWeight() {
  const rows = measure();
  return (
    <table>
      <thead>
        <tr>
          <th>Detalle</th>
          <th>Las 96, sin comprimir</th>
          <th>Con gzip</th>
          <th>Por loseta</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ detail, bytes, gzip, perTile }) => (
          <tr key={detail}>
            <td>
              <code>{detail}</code>
            </td>
            <td className="lamina-mono">{kb(bytes)} kB</td>
            <td className="lamina-mono">{kb(gzip)} kB</td>
            <td className="lamina-mono">{kb(perTile)} kB</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

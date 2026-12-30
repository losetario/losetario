// La única página: un Server Component. No lleva "use client", así que las
// losetas se dibujan en el servidor y al navegador llega SVG ya armado, sin
// JavaScript de losetario.
//
//   FirstTile              el primer ejemplo, tal cual (copia de examples/first-tile.tsx)
//   fila de día   ┐        las mismas 6 losetas dos veces; solo cambian
//   fila de noche ┘        las variables --tg-* de su contenedor
//
// Los colores van por CSS: .dia y .noche definen cada una su juego de
// variables, y como `.noche .tile-glyph` pesa más que `.tile-glyph` (la regla
// de FirstTile), cada fila usa los suyos.
import { TileSvg, tileById, cssVariables, DAY, NIGHT, type TileId } from "losetario";
import FirstTile from "./first-tile";

const ROW: TileId[] = ["A", "C", "E", "K", "U", "X"];

function Row({ mode }: { mode: "dia" | "noche" }) {
  const when = mode === "dia" ? "de día" : "de noche";
  return (
    <ul className={mode} style={{ display: "flex", gap: 12, listStyle: "none", padding: 16, margin: 0, borderRadius: 8 }}>
      {ROW.map((id) => (
        <li key={id}>
          {/* uid distinto en cada fila: dos losetas con el mismo uid comparten ids de recorte */}
          <TileSvg t={tileById(id)} uid={`${mode}-${id}`} size={88} label={`Loseta ${id}, ${when}`} />
        </li>
      ))}
    </ul>
  );
}

export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <style>{`.dia .tile-glyph { ${cssVariables(DAY)} }\n.noche { background: #1d1a14; }\n.noche .tile-glyph { ${cssVariables(NIGHT)} }`}</style>
      <h1>losetario con Next</h1>
      <p>El primer ejemplo:</p>
      <FirstTile />
      <h2>Seis losetas de día</h2>
      <Row mode="dia" />
      <h2>Las mismas, de noche</h2>
      <Row mode="noche" />
    </main>
  );
}

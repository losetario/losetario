// Un campo pintado con el color de un jugador.
//
// `tints` recibe { label, fill }: la etiqueta del campo y su relleno. El
// color va bajo los caminos, la muralla y lo construido, así que se ven
// encima. `play` marca el campo de la jugada para quien lee el SVG como texto.
import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// F3 es el campo entre la ciudad y el camino de la D. "#c0392b" es el rojo del
// jugador; "b3" al final lo deja al 70 % de opacidad, para que se vea el pasto.
const TINTS: FieldTint[] = [{ label: "F3", fill: "#c0392bb3", play: true }];

export default function Tinted() {
  return (
    <>
      {/* "campo-pintado" es una clase tuya: cualquier nombre sirve, solo tiene que envolver la loseta. */}
      <style>{`.campo-pintado { ${cssVariables(DAY)} }`}</style>
      <svg className="campo-pintado" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Ciudad al norte, camino de este a oeste, con el campo entre la ciudad y el camino pintado de rojo">
        <TileArt t={tileById("D")} uid="pintar-d" tints={TINTS} />
      </svg>
    </>
  );
}

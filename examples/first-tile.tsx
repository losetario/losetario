// El primer ejemplo: una loseta con color, con su `uid` y con nombre accesible.
// Este mismo archivo es el que muestran el README y el sitio, y el que compila
// la prueba de humo: si deja de funcionar, se nota en los tres lados.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function FirstTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} uid="d" size={160} label="Ciudad al norte, camino de este a oeste" />
    </>
  );
}

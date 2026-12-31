// El primer ejemplo: una loseta con color, con su `uid` y con nombre accesible.
// Es la D a 160 px, con los colores de día.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function FirstTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} uid="d" size={160} label="Ciudad al norte, camino de este a oeste" />
    </>
  );
}

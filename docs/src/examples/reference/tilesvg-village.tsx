import { TileSvg, type TileDetail, type TileHouses } from "losetario/TileArt";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// El detalle fino de "full", pero con la aldea: pocas casas y un claro.
const detail: TileDetail = "full";
const houses: TileHouses = "village";

export default function Village() {
  return (
    <div className="ref-aldea">
      <style>{`.ref-aldea .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("R")} turn={180} size={160} uid="ref-r-aldea" detail={detail} houses={houses} label="Ciudad al este, al sur y al oeste, campo al norte" />
    </div>
  );
}

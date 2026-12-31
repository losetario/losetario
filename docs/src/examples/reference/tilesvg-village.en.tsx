import { TileSvg, type TileDetail, type TileHouses } from "losetario/TileArt";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// The fine detail of "full", but with the village: few houses and a clearing.
const detail: TileDetail = "full";
const houses: TileHouses = "village";

export default function Village() {
  return (
    <div className="ref-aldea">
      <style>{`.ref-aldea .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("R")} turn={180} size={160} uid="ref-r-aldea" detail={detail} houses={houses} label="City to the east, south and west, field to the north" />
    </div>
  );
}

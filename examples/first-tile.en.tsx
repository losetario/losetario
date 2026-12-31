// The first example: one tile, in colour, with its `uid` and an accessible name.
// It is tile D at 160 px, in the day colours.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function FirstTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} uid="d" size={160} label="City to the north, road from east to west" />
    </>
  );
}

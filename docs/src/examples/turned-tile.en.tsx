import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function TurnedTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} turn={90} uid="d-90" size={160} label="City to the east, road from north to south" />
    </>
  );
}

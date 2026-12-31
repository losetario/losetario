// A field painted in a player's colour.
//
// `tints` takes { label, fill }: the field's label and its fill. The
// colour goes under the roads, the wall and what is built, so those show
// on top. `play` marks the field of the move for whoever reads the SVG as text.
import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// F3 is the field between the city and the road on tile D. "#c0392b" is the
// player's red; the "b3" at the end leaves it at 70 % opacity, so the grass shows.
const TINTS: FieldTint[] = [{ label: "F3", fill: "#c0392bb3", play: true }];

export default function Tinted() {
  return (
    <>
      {/* "campo-pintado" is a class of yours: any name works, it only has to wrap the tile. */}
      <style>{`.campo-pintado { ${cssVariables(DAY)} }`}</style>
      <svg className="campo-pintado" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="City to the north, road from east to west, with the field between the city and the road painted red">
        <TileArt t={tileById("D")} uid="pintar-d" tints={TINTS} />
      </svg>
    </>
  );
}

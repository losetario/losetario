import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY } from "losetario";

// Where a figure goes in the city (C2) of tile D, unturned.
const anchor = anchorOf("D", 0, "C2");
const box = anchor ? figureBox(anchor, poseOf("C2")) : null;

export default function PlaceAFigure() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} className="tile-glyph" role="img" aria-label="City to the north, road from east to west, with a figure in the city">
        <TileArt t={tileById("D")} uid="d-figure" />
        {box && (
          <path
            d={`M${box.x + box.width / 2} ${box.y} L${box.x + box.width} ${box.y + box.height / 2} L${box.x + box.width / 2} ${box.y + box.height} L${box.x} ${box.y + box.height / 2} Z`}
            fill="#1e3a5f"
            stroke="#f7efdf"
          />
        )}
      </svg>
    </>
  );
}

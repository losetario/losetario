import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY } from "losetario";

// Where a figure goes in the city (C2) of tile D, unturned. The diamond sits
// in the standing figure's template (38 × 48), inside its envelope.
const anchor = anchorOf("D", 0, "C2");
const box = anchor ? figureBox(anchor, poseOf("C2")) : null;

export default function PlaceAFigure() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} className="tile-glyph" role="img" aria-label="City to the north, road from east to west, with a figure in the city">
        <TileArt t={tileById("D")} uid="d-figure" />
        {box && (
          <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox="0 0 38 48">
            <path d="M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" fill="#1e3a5f" stroke="#f7efdf" strokeWidth={1} strokeLinejoin="round" />
          </svg>
        )}
      </svg>
    </>
  );
}

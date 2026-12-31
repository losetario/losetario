// The same anchor with the box as it is and with the box made bigger.
//
//   figureBox(anchor, pose)        the box the anchor guarantees
//   figureBox(anchor, pose, 1.6)   1.6 times bigger: it grows from the centre
//                                  and is clamped again to the tile's edge
//
// The guarantee holds only for the first one.
import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY } from "losetario";

const anchor = anchorOf("D", 0, "C2")!;
const SCALES = [1, 1.6];

export default function Scale() {
  return (
    <>
      <style>{`.escala .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="escala" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {SCALES.map((scale) => {
          const box = figureBox(anchor, poseOf("C2"), scale);
          return (
            <svg key={scale} className="tile-glyph" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label={`City to the north, road from east to west, with the knight's box at scale ${scale.toLocaleString("en-GB")}`}>
              <TileArt t={tileById("D")} uid={`escala-${scale}`} />
              <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="#1e3a5f55" stroke="#1e3a5f" strokeWidth={1} />
            </svg>
          );
        })}
      </div>
    </>
  );
}

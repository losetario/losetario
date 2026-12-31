// Tile C with the town and with the village, both with all the fine detail.
//
//   houses="town"      the city full of houses
//   houses="village"   a few bigger houses and a clearing for the knight
//
// The diamond marks the knight's anchor: it is the same in both.
import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY, type TileHouses } from "losetario";

const HOUSES: { houses: TileHouses; label: string }[] = [
  { houses: "town", label: "City on all four sides with a shield, with the town and the knight's figure" },
  { houses: "village", label: "City on all four sides with a shield, with the village and the knight's figure" },
];

const box = figureBox(anchorOf("C", 0, "C1")!, poseOf("C1"));

export default function Houses() {
  return (
    <>
      <style>{`.aldea .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="aldea" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {HOUSES.map(({ houses, label }) => (
          <svg key={houses} className="tile-glyph" viewBox="-4 -4 112 112" width={180} height={180} role="img" aria-label={label}>
            <TileArt t={tileById("C")} uid={`aldea-${houses}`} detail="full" houses={houses} />
            {/* The standing figure from "Place a figure": the figureBox box with the 38 × 48 template. It only marks where the knight goes. */}
            <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox="0 0 38 48">
              <path d="M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" fill="#1e3a5f" stroke="#f7efdf" strokeWidth={1} strokeLinejoin="round" />
            </svg>
          </svg>
        ))}
      </div>
    </>
  );
}

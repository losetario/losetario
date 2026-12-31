// A whole city highlighted, with the tile turned.
//
//   shapeOf(letter, label) ──► outline of the feature, with the tile UNTURNED
//   transform="rotate(turn 50 50)" ──► the same outline, turned with the tile
//
// The outline comes in cells of 2 × 2 units: it is for marking, not for
// tracing a fine border. It needs no state: it draws the same on the server.
import { TileArt, tileById, shapeOf, cssVariables, DAY, type Turn } from "losetario";

const TURN: Turn = 90;
const city = shapeOf("N", "C1");

export default function Highlight() {
  return (
    <>
      <style>{`.resaltar { ${cssVariables(DAY)} }`}</style>
      <svg className="resaltar" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Tile N turned 90°, with its city highlighted in blue">
        <TileArt t={tileById("N")} turn={TURN} uid="resaltar-n" />
        {city && <path d={city} transform={`rotate(${TURN} 50 50)`} fill="#1e3a5f" fillOpacity={0.5} />}
      </svg>
    </>
  );
}

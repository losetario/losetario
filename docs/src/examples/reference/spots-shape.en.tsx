import { TileArt } from "losetario/TileArt";
import { shapeOf } from "losetario/spots";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// The silhouette of road R1 of tile D, in 2 × 2 cells, over the tile.
const road = shapeOf("D", "R1");

export default function Shape() {
  return (
    <div className="ref-silueta">
      <style>{`.ref-silueta { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Tile D with the silhouette of its road marked in blue">
        <TileArt t={tileById("D")} uid="ref-d-silueta" />
        {road && <path d={road} fill="#1e3a5f" fillOpacity={0.55} />}
      </svg>
    </div>
  );
}

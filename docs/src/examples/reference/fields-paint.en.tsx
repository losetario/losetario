import { fieldPath } from "losetario/fields";
import { TileArt } from "losetario/TileArt";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// The outline of field F3 of tile D (the one above the road), unturned.
const field = fieldPath("D", "F3");

export default function Field() {
  return (
    <div className="ref-campo">
      <style>{`.ref-campo { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Tile D with the outline of its field F3 marked with a blue line">
        <TileArt t={tileById("D")} uid="ref-d-campo" />
        <path d={field} fill="none" stroke="#1e3a5f" strokeWidth={2} strokeDasharray="4 3" />
      </svg>
    </div>
  );
}

import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// The same, with a different uid for each tile.
const red: FieldTint[] = [{ label: "F3", fill: "#c0392b" }];

export default function NoClash() {
  return (
    <div className="faq-sin-choque lamina-figura-items">
      <style>{`.faq-sin-choque { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="Tile U with its west field painted red, clipped right">
        <TileArt t={tileById("U")} uid="mesa-0" tints={red} />
      </svg>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="Tile D with its field between the city and the road painted red">
        <TileArt t={tileById("D")} uid="mesa-1" tints={red} />
      </svg>
    </div>
  );
}

import { TileArt, tileById, cssVariables, DAY, type FieldTint } from "losetario";

// Two tiles with field F3 painted and the SAME uid.
// The second one uses the first one's clip bt-choque-F3: it paints tile U's field.
const red: FieldTint[] = [{ label: "F3", fill: "#c0392b" }];

export default function Clash() {
  return (
    <div className="faq-choque lamina-figura-items">
      <style>{`.faq-choque { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="Tile U with its west field painted red">
        <TileArt t={tileById("U")} uid="choque" tints={red} />
      </svg>
      <svg viewBox="-4 -4 112 112" width={128} height={128} role="img" aria-label="Tile D with the red where tile U's field would be">
        <TileArt t={tileById("D")} uid="choque" tints={red} />
      </svg>
    </div>
  );
}

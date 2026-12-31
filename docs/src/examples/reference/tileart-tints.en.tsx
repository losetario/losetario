import { TileArt, type FieldTint } from "losetario/TileArt";
import { tileById } from "losetario/tiles";
import { cssVariables, DAY } from "losetario/palette";

// Field F2 of tile V, painted in a player's colour.
// "play" marks it as the one of the move: it comes out as data-play="1".
const tints: FieldTint[] = [{ label: "F2", fill: "#c0392b", play: true }];

export default function Tints() {
  return (
    <div className="ref-tintes">
      <style>{`.ref-tintes { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label="Road curve from south to west, with the outer field painted red">
        <TileArt t={tileById("V")} uid="ref-v-tinte" tints={tints} />
      </svg>
    </div>
  );
}

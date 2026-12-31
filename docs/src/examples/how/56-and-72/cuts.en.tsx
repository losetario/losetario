// Tile L at three sizes, each with the detail it gets.
//
//   detailFor(px):   px < MICRO_BELOW_PX ──► "micro"
//                    px < MINI_BELOW_PX  ──► "mini"
//                    the rest            ──► "full"
//
// TileSvg already chooses on its own with detailFor(size). Here we ask by
// hand so that the code shows the calculation.
//
// `size` includes the shadow margin: the tile takes 100 of the 112 units of
// the <svg>. That is why we ask for size = px × 112 / 100: that way the tile
// shows at exactly px.
import { TileSvg, tileById, detailFor, MINI_BELOW_PX, MICRO_BELOW_PX, cssVariables, DAY } from "losetario";

const SIZES = [MICRO_BELOW_PX - 8, MICRO_BELOW_PX, MINI_BELOW_PX];

export default function Cuts() {
  return (
    <>
      <style>{`.cortes .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="cortes" style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
        {SIZES.map((px) => (
          <figure key={px} style={{ margin: 0, textAlign: "center" }}>
            <TileSvg t={tileById("L")} uid={`corte-${px}`} size={(px * 112) / 100} detail={detailFor(px)} />
            <figcaption>
              <code>{px} px</code> · <code>{detailFor(px)}</code>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

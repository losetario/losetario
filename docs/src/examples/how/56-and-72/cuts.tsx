// La loseta L a tres tamaños, cada una con el detalle que le toca.
//
//   detailFor(px):   px < MICRO_BELOW_PX ──► "micro"
//                    px < MINI_BELOW_PX  ──► "mini"
//                    el resto            ──► "full"
//
// TileSvg ya elige solo con detailFor(size). Aquí se pide a mano para que el
// código muestre la cuenta.
//
// `size` incluye el margen de la sombra: la loseta ocupa 100 de las 112
// unidades del <svg>. Por eso se pide size = px × 112 / 100: así la loseta
// se ve justo de px.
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

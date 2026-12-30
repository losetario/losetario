import { TileArt, detailFor, tileById, cssVariables, DAY } from "losetario";

// La C a 48 px. TileArt sin detail dibuja "full", el detalle completo.
// detailFor(48) pide "micro": la aldea, con pocas casas y un claro.
const PX = 48;

export default function SmallDetail() {
  return (
    <div className="faq-detalle lamina-figura-items">
      <style>{`.faq-detalle { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={PX} height={PX} role="img" aria-label="La C a 48 px con detalle completo">
        <TileArt t={tileById("C")} uid="faq-c-full" />
      </svg>
      <svg viewBox="-4 -4 112 112" width={PX} height={PX} role="img" aria-label="La C a 48 px con el detalle que pide detailFor">
        <TileArt t={tileById("C")} uid="faq-c-micro" detail={detailFor(PX)} />
      </svg>
    </div>
  );
}

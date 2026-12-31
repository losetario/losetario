import { TileArt, detailFor, tileById, cssVariables, DAY } from "losetario";

// Tile C at 48 px. TileArt without detail draws "full", the complete detail.
// detailFor(48) asks for "micro": the village, with few houses and a clearing.
const PX = 48;

export default function SmallDetail() {
  return (
    <div className="faq-detalle lamina-figura-items">
      <style>{`.faq-detalle { ${cssVariables(DAY)} }`}</style>
      <svg viewBox="-4 -4 112 112" width={PX} height={PX} role="img" aria-label="Tile C at 48 px with full detail">
        <TileArt t={tileById("C")} uid="faq-c-full" />
      </svg>
      <svg viewBox="-4 -4 112 112" width={PX} height={PX} role="img" aria-label="Tile C at 48 px with the detail detailFor asks for">
        <TileArt t={tileById("C")} uid="faq-c-micro" detail={detailFor(PX)} />
      </svg>
    </div>
  );
}

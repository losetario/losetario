// La loseta C con el pueblo y con la aldea, las dos con todo el detalle fino.
//
//   houses="town"      la ciudad llena de casas
//   houses="village"   pocas casas más grandes y un claro para el caballero
//
// El rombo marca el ancla del caballero: es la misma en las dos.
import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY, type TileHouses } from "losetario";

const HOUSES: { houses: TileHouses; label: string }[] = [
  { houses: "town", label: "Ciudad en los cuatro lados con escudo, con el pueblo y la ficha del caballero" },
  { houses: "village", label: "Ciudad en los cuatro lados con escudo, con la aldea y la ficha del caballero" },
];

const box = figureBox(anchorOf("C", 0, "C1")!, poseOf("C1"));

export default function Houses() {
  return (
    <>
      <style>{`.aldea .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="aldea" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {HOUSES.map(({ houses, label }) => (
          <svg key={houses} className="tile-glyph" viewBox="-4 -4 112 112" width={180} height={180} role="img" aria-label={label}>
            <TileArt t={tileById("C")} uid={`aldea-${houses}`} detail="full" houses={houses} />
            {/* La ficha de pie de «Poner una ficha»: la caja de figureBox con la plantilla de 38 × 48. Solo marca dónde queda el caballero. */}
            <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox="0 0 38 48">
              <path d="M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" fill="#1e3a5f" stroke="#f7efdf" strokeWidth={1} strokeLinejoin="round" />
            </svg>
          </svg>
        ))}
      </div>
    </>
  );
}

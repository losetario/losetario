import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY } from "losetario";

// Dónde va una ficha en la ciudad (C2) de la D sin girar.
//
// El rombo va en la plantilla de la ficha de pie: 38 × 48, la misma
// proporción que la caja de figureBox. Una ficha acostada (la de un campo,
// F…) va en una plantilla de 40 × 40: la muestra «Dibujar tu propia ficha».
const anchor = anchorOf("D", 0, "C2");
const box = anchor ? figureBox(anchor, poseOf("C2")) : null;

export default function PlaceAFigure() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      {/* El mismo marco que usa TileSvg: la loseta ocupa de 0 a 100 y el margen de 4 deja ver la sombra del canto. */}
      <svg viewBox="-4 -4 112 112" width={160} height={160} className="tile-glyph" role="img" aria-label="Ciudad al norte, camino de este a oeste, con una ficha en la ciudad">
        <TileArt t={tileById("D")} uid="d-ficha" />
        {box && (
          <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox="0 0 38 48">
            <path d="M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" fill="#1e3a5f" stroke="#f7efdf" strokeWidth={1} strokeLinejoin="round" />
          </svg>
        )}
      </svg>
    </>
  );
}

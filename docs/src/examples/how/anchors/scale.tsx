// La misma ancla con la caja tal cual y con la caja agrandada.
//
//   figureBox(ancla, pose)        la caja que garantiza el ancla
//   figureBox(ancla, pose, 1.6)   1,6 veces más grande: crece desde el centro
//                                 y se vuelve a acotar al borde de la loseta
//
// La garantía vale solo para la primera.
import { TileArt, tileById, anchorOf, figureBox, poseOf, cssVariables, DAY } from "losetario";

const anchor = anchorOf("D", 0, "C2")!;
const SCALES = [1, 1.6];

export default function Scale() {
  return (
    <>
      <style>{`.escala .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="escala" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {SCALES.map((scale) => {
          const box = figureBox(anchor, poseOf("C2"), scale);
          return (
            <svg key={scale} className="tile-glyph" viewBox="-4 -4 112 112" width={160} height={160} role="img" aria-label={`Ciudad al norte, camino de este a oeste, con la caja del caballero a escala ${scale.toLocaleString("es-CL")}`}>
              <TileArt t={tileById("D")} uid={`escala-${scale}`} />
              <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="#1e3a5f55" stroke="#1e3a5f" strokeWidth={1} />
            </svg>
          );
        })}
      </div>
    </>
  );
}

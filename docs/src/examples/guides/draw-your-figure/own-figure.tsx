// Tu propia ficha, dibujada en la plantilla y puesta en cada ancla.
//
// La plantilla mide 38 × 48 de pie y 40 × 40 acostada: la misma proporción
// que la caja de figureBox. Por eso basta un <svg> anidado con ese viewBox
// del tamaño de la caja, sin cuentas ni escalas propias.
//
//   anchorOf ──► figureBox(ancla, pose) ──► <svg x y width height viewBox="0 0 38 48">
//                                                └── tu dibujo, dentro de la envolvente
import { TileArt, tileById, anchorOf, figureBox, poseOf, layoutOf, cssVariables, DAY, type FigurePose, type TileId, type Turn } from "losetario";

// Las dos figuras, en coordenadas de la plantilla. Las dos caben en su envolvente.
const FIGURE: Record<FigurePose, { viewBox: string; d: string }> = {
  standing: { viewBox: "0 0 38 48", d: "M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" },
  lying: { viewBox: "0 0 40 40", d: "M4.5 20A15.5 7 0 1 0 35.5 20A15.5 7 0 1 0 4.5 20Z" },
};

const ID: TileId = "K";
const TURN: Turn = 0;

// Las etiquetas de la loseta que tienen ancla: ciudad, camino y campos.
const labels = [...new Set(layoutOf(ID, TURN).flat())].filter((label) => anchorOf(ID, TURN, label));

export default function OwnFigure() {
  return (
    <>
      <style>{`.ficha-propia { ${cssVariables(DAY)} }`}</style>
      <svg className="ficha-propia" viewBox="-4 -4 112 112" width={200} height={200} role="img" aria-label={`Loseta K con una ficha propia en cada ancla: ${labels.join(", ")}`}>
        <TileArt t={tileById(ID)} turn={TURN} uid="ficha-k" />
        {labels.map((label) => {
          const pose = poseOf(label);
          const box = figureBox(anchorOf(ID, TURN, label)!, pose);
          return (
            <svg key={label} x={box.x} y={box.y} width={box.width} height={box.height} viewBox={FIGURE[pose].viewBox}>
              <path d={FIGURE[pose].d} fill="#1e3a5f" stroke="#f7efdf" strokeWidth={1} strokeLinejoin="round" />
            </svg>
          );
        })}
      </svg>
    </>
  );
}

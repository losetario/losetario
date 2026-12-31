// Your own figure, drawn in the template and placed on each anchor.
//
// The template is 38 × 48 standing and 40 × 40 lying: the same ratio as
// figureBox's box. That is why a nested <svg> with that viewBox, the size of
// the box, is enough, with no maths or scaling of your own.
//
//   anchorOf ──► figureBox(anchor, pose) ──► <svg x y width height viewBox="0 0 38 48">
//                                                 └── your drawing, inside the envelope
import { TileArt, tileById, anchorOf, figureBox, poseOf, layoutOf, cssVariables, DAY, type FigurePose, type TileId, type Turn } from "losetario";

// The two figures, in template coordinates. Both fit in their envelope.
const FIGURE: Record<FigurePose, { viewBox: string; d: string }> = {
  standing: { viewBox: "0 0 38 48", d: "M21.5 5.5L32.5 23.5L21.5 41.5L10.5 23.5Z" },
  lying: { viewBox: "0 0 40 40", d: "M4.5 20A15.5 7 0 1 0 35.5 20A15.5 7 0 1 0 4.5 20Z" },
};

const ID: TileId = "K";
const TURN: Turn = 0;

// The tile's labels that have an anchor: city, road and fields.
const labels = [...new Set(layoutOf(ID, TURN).flat())].filter((label) => anchorOf(ID, TURN, label));

export default function OwnFigure() {
  return (
    <>
      <style>{`.ficha-propia { ${cssVariables(DAY)} }`}</style>
      <svg className="ficha-propia" viewBox="-4 -4 112 112" width={200} height={200} role="img" aria-label={`Tile K with a figure of your own on each anchor: ${labels.join(", ")}`}>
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

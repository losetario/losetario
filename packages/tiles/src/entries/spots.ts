// La puerta `losetario/spots`: dónde va cada meeple y qué hay dibujado en
// cada punto de la loseta. Reexporta por lista, nunca con `export *`.
//
// Los nombres figure* son los de verdad; los meeple* son sus alias de siempre
// (el mismo valor), marcados @deprecated y vivos todo 1.x.
export { anchorOf, drawnAt, elementAt, FIGURE_SIZE, figureBox, figureSize, figureSpan, holdFor, labelAt, MEEPLE_SIZE, meepleBox, meepleSize, meepleSpan, poseOf, shapeOf, type Anchor, type Cls, type FigurePose, type MeeplePose } from "../spots";

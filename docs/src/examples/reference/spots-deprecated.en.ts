import { FIGURE_SIZE, figureBox, figureSize, figureSpan, MEEPLE_SIZE, meepleBox, meepleSize, meepleSpan, type FigurePose, type MeeplePose } from "losetario/spots";

// The meeple* names are aliases of the figure* ones: the same value.
const pose: MeeplePose = "lying";
const same: FigurePose = pose;

export default {
  "meepleBox === figureBox": meepleBox === figureBox,
  "meepleSize === figureSize": meepleSize === figureSize,
  "meepleSpan === figureSpan": meepleSpan === figureSpan,
  "MEEPLE_SIZE === FIGURE_SIZE": MEEPLE_SIZE === FIGURE_SIZE,
  same,
};

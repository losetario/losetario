import { anchorOf, FIGURE_SIZE, figureBox, figureSize, figureSpan, holdFor, poseOf, type Anchor, type FigurePose } from "losetario/spots";

// Where a figure goes in the city (C2) of tile D, unturned and turned 90°.
const anchor: Anchor | null = anchorOf("D", 0, "C2");
const pose: FigurePose = poseOf("C2");

export default {
  "anchorOf('D', 0, 'C2')": anchor,
  "anchorOf('D', 90, 'C2')": anchorOf("D", 90, "C2"),
  "anchorOf('D', 0, 'C9')": anchorOf("D", 0, "C9"),
  "poseOf('C2')": pose,
  "poseOf('F3')": poseOf("F3"),
  box: anchor && figureBox(anchor, pose),
  "box × 1.25": anchor && figureBox(anchor, pose, 1.25),
  size: anchor && figureSize(anchor.r, pose),
  "figureSpan(30, 'standing')": figureSpan(30, "standing"),
  "figureSpan(30, 'lying')": figureSpan(30, "lying"),
  "holdFor(26, 'standing')": holdFor(26, "standing"),
  FIGURE_SIZE,
};

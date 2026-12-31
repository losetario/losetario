import { cssVariables, DAY, inlineColors, NIGHT, type TileColor } from "losetario/palette";

// For a style sheet: the 20 variables, one per line.
const css = cssVariables(NIGHT);

// For an <img> or an e-mail: the colours written inside the SVG.
const grass: TileColor = "--tg-grass";
const svg = `<path fill="var(${grass})" />`;

export default {
  variables: Object.keys(DAY).length,
  "cssVariables(NIGHT)": css.split("\n").slice(0, 3),
  "inlineColors(svg)": inlineColors(svg),
  "inlineColors(svg, NIGHT)": inlineColors(svg, NIGHT),
};

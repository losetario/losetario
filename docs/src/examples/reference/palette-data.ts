import { cssVariables, DAY, inlineColors, NIGHT, type TileColor } from "losetario/palette";

// Para una hoja de estilos: las 20 variables, una por línea.
const css = cssVariables(NIGHT);

// Para un <img> o un correo: los colores escritos dentro del SVG.
const grass: TileColor = "--tg-grass";
const svg = `<path fill="var(${grass})" />`;

export default {
  variables: Object.keys(DAY).length,
  "cssVariables(NIGHT)": css.split("\n").slice(0, 3),
  "inlineColors(svg)": inlineColors(svg),
  "inlineColors(svg, NIGHT)": inlineColors(svg, NIGHT),
};

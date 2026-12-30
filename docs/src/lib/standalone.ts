// Un SVG suelto, para guardarlo como archivo: los .svg de la Galería, la
// franja del README, la imagen social y el favicon.
//
//   TileSvg ──► var(--tg-*), sin xmlns ──► inlineColors + xmlns ──► abre solo
//
// Fuera de una página no hay hoja de estilos que defina las variables, y un
// archivo sin xmlns no abre. Si queda un var( se lanza un error: mejor que el
// build falle a que salga una loseta sin color.
import { inlineColors, type TileColor } from "losetario";

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

export function standalone(markup: string, colors: Readonly<Record<TileColor, string>>, name = "un SVG suelto"): string {
  const svg = inlineColors(markup, colors);
  const withNs = svg.includes("xmlns=") ? svg : svg.replace("<svg", `<svg ${SVG_NS}`);
  if (withNs.includes("var(")) throw new Error(`lamina: quedó un var( en ${name}`);
  return withNs;
}

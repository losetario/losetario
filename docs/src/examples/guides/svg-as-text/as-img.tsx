// Una loseta como texto SVG, y ese texto dentro de un <img>.
//
//   TileSvg ──► renderToStaticMarkup ──► + xmlns ──► inlineColors(DAY) ──► texto listo
//
// Un <img> no lee la hoja de estilos de la página, así que las variables
// var(--tg-*) no tendrían valor. inlineColors escribe los colores de verdad.
// Y sin xmlns, un SVG suelto no se dibuja.
import { renderToStaticMarkup } from "react-dom/server";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";

/** La loseta R como texto SVG, con sus colores escritos y su xmlns. */
export function tileAsText(): string {
  const markup = renderToStaticMarkup(<TileSvg t={tileById("R")} uid="r-texto" size={160} />);
  return inlineColors(markup.replace("<svg ", `<svg xmlns="${SVG_NS}" `), DAY);
}

export default function AsImage() {
  const src = `data:image/svg+xml,${encodeURIComponent(tileAsText())}`;
  return <img src={src} width={160} height={160} alt="Ciudad en tres lados, campo al sur" />;
}

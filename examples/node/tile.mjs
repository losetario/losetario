// Una loseta como texto SVG, lista para guardar en disco.
//
//   TileSvg ──► renderToStaticMarkup ──► + xmlns ──► inlineColors(DAY) ──► out/tile-D.svg
//
// Dos pasos que un navegador perdona y un archivo suelto no:
//   - xmlns: sin él, un .svg abierto solo (o en un <img>) no se dibuja.
//   - inlineColors: TileSvg pinta con variables CSS (var(--tg-*)). Fuera de
//     una página no hay hoja de estilos que las defina, así que se escriben
//     los colores de verdad dentro del SVG.
//
// Sin JSX a propósito: createElement corre en Node tal cual, sin compilar.
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Agrega xmlns a la etiqueta <svg> de afuera, si no lo trae. */
const withNamespace = (svg) => (svg.startsWith("<svg xmlns=") ? svg : svg.replace(/^<svg /, `<svg xmlns="${SVG_NS}" `));

const markup = renderToStaticMarkup(
  createElement(TileSvg, { t: tileById("D"), uid: "d", size: 160, label: "Ciudad al norte, camino de este a oeste" }),
);
const svg = inlineColors(withNamespace(markup), DAY);

mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
const file = new URL("./out/tile-D.svg", import.meta.url);
writeFileSync(file, svg + "\n");
console.log(`out/tile-D.svg: ${svg.length} caracteres`);

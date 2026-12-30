import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, TileSvg, tileById } from "losetario";

// La V con su campo F2 pintado como el de la jugada, y uid "7".
const art = renderToStaticMarkup(
  createElement("svg", null, createElement(TileArt, { t: tileById("V"), uid: "7", tints: [{ label: "F2", fill: "#c0392b", play: true }] })),
);
const svg = renderToStaticMarkup(createElement(TileSvg, { t: tileById("V"), uid: "7", label: "Loseta V" }));

export default {
  // Lo primero que escribe TileArt: su <g> y el recorte de la loseta.
  start: art.slice("<svg>".length, art.indexOf("</clipPath>") + "</clipPath>".length),
  // Los recortes, en orden: el de la loseta y uno por campo pintado.
  clipPaths: [...art.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]),
  // El rectángulo del campo pintado.
  tint: art.match(/<rect x="0" y="0"[^>]*><\/rect>/)?.[0] ?? null,
  // La etiqueta de apertura de TileSvg.
  tileSvg: svg.slice(0, svg.indexOf(">") + 1),
};

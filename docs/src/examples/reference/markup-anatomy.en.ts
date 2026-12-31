import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, TileSvg, tileById } from "losetario";

// Tile V with its field F2 painted as the one of the move, and uid "7".
const art = renderToStaticMarkup(
  createElement("svg", null, createElement(TileArt, { t: tileById("V"), uid: "7", tints: [{ label: "F2", fill: "#c0392b", play: true }] })),
);
const svg = renderToStaticMarkup(createElement(TileSvg, { t: tileById("V"), uid: "7", label: "Tile V" }));

export default {
  // The first thing TileArt writes: its <g> and the tile's clip.
  start: art.slice("<svg>".length, art.indexOf("</clipPath>") + "</clipPath>".length),
  // The clips, in order: the tile's and one per painted field.
  clipPaths: [...art.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]),
  // The rectangle of the painted field.
  tint: art.match(/<rect x="0" y="0"[^>]*><\/rect>/)?.[0] ?? null,
  // The opening tag of TileSvg.
  tileSvg: svg.slice(0, svg.indexOf(">") + 1),
};

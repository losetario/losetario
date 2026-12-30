import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, tileById, type TileDetail } from "losetario";

// Cuánto texto SVG escribe la C en cada detalle.
const bytes = (detail: TileDetail) => renderToStaticMarkup(createElement("svg", null, createElement(TileArt, { t: tileById("C"), uid: "c", detail }))).length;

export default { full: bytes("full"), mini: bytes("mini"), micro: bytes("micro") };

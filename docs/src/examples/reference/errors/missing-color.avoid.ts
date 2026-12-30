import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, tileById, inlineColors } from "losetario";

// Fuera de una página no hay hoja de estilos: el color del campo va escrito.
const tile = createElement(TileArt, { t: tileById("V"), uid: "v", tints: [{ label: "F2", fill: "#c0392b" }] });
const svg = renderToStaticMarkup(createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-4 -4 112 112" }, tile));

const ready = inlineColors(svg);

export default { "var( que quedan": (ready.match(/var\(/g) ?? []).length, bytes: ready.length };

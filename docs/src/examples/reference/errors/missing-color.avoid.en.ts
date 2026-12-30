import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, tileById, inlineColors } from "losetario";

// Outside a page there is no stylesheet: the field's colour is written out.
const tile = createElement(TileArt, { t: tileById("V"), uid: "v", tints: [{ label: "F2", fill: "#c0392b" }] });
const svg = renderToStaticMarkup(createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-4 -4 112 112" }, tile));

const ready = inlineColors(svg);

export default { "var( left": (ready.match(/var\(/g) ?? []).length, bytes: ready.length };

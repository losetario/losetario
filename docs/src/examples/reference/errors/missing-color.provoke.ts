import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, tileById, inlineColors, TilesError } from "losetario";

// El campo va pintado con una variable propia del sitio, --jugador-rojo.
// La paleta no la conoce, así que inlineColors no sabe con qué cambiarla.
const tile = createElement(TileArt, { t: tileById("V"), uid: "v", tints: [{ label: "F2", fill: "var(--jugador-rojo)" }] });
const svg = renderToStaticMarkup(createElement("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-4 -4 112 112" }, tile));

let caught: { code: string; message: string } | null = null;
try {
  inlineColors(svg);
} catch (error) {
  if (error instanceof TilesError) caught = { code: error.code, message: error.message };
}

export default caught;

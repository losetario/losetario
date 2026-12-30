// Un tablero chico: 3 columnas × 2 filas de losetas, en un solo SVG.
//
//   ┌──────┬──────┬──────┐   cada casilla mide 100 × 100 unidades,
//   │  D   │  U   │  V   │   que es justo lo que ocupa TileArt:
//   ├──────┼──────┼──────┤   se corre cada loseta con un <g transform>
//   │  E   │  K   │  B   │
//   └──────┴──────┴──────┘
//
// TileArt (y no TileSvg) porque aquí el <svg> de afuera es uno solo, el del
// tablero. Cada loseta lleva su propio uid: sus recortes (clipPath) tienen id,
// y dos losetas con el mismo uid se recortarían una con la forma de la otra.
//
// Las losetas son de muestra: no es una jugada que cumpla las reglas.
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileArt, tileById, detailFor, inlineColors, DAY, NIGHT } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";
const CELL_PX = 96; // el tamaño con que se ve cada loseta en pantalla
const COLUMNS = 3;
const ROWS = 2;

// [letra, giro horario en grados: 0, 90, 180 o 270]
const BOARD = [
  ["D", 0], ["U", 90], ["V", 180],
  ["E", 0], ["K", 270], ["B", 0],
];

const board = createElement(
  "svg",
  {
    xmlns: SVG_NS,
    viewBox: `0 0 ${COLUMNS * 100} ${ROWS * 100}`,
    width: COLUMNS * CELL_PX,
    height: ROWS * CELL_PX,
    role: "img",
    "aria-label": "Tablero de muestra de 3 por 2 losetas",
  },
  BOARD.map(([id, turn], i) =>
    createElement(
      "g",
      { key: i, transform: `translate(${(i % COLUMNS) * 100} ${Math.floor(i / COLUMNS) * 100})` },
      createElement(TileArt, { t: tileById(id), turn, uid: `mesa-${i}`, detail: detailFor(CELL_PX) }),
    ),
  ),
);

const markup = renderToStaticMarkup(board);
mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
// El mismo marcado con los colores de día y con los de noche
for (const [name, colors] of [["day", DAY], ["night", NIGHT]]) {
  const svg = inlineColors(markup, colors);
  writeFileSync(new URL(`./out/board-${name}.svg`, import.meta.url), svg + "\n");
  console.log(`out/board-${name}.svg: ${svg.length} caracteres`);
}

// La misma loseta, guardada en disco: como .svg y como .png de 1200 × 630.
//
//   node to-files.mjs   →   loseta-R.svg y loseta-R.png en esta carpeta
//
// Necesita: npm install losetario@next react react-dom sharp
//
// Sin JSX: createElement corre en Node tal cual. El .png lo hace sharp.
// Casi ninguna red social acepta SVG.
import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";

const markup = renderToStaticMarkup(createElement(TileSvg, { t: tileById("R"), uid: "r", size: 560 }));
const svg = inlineColors(markup.replace("<svg ", `<svg xmlns="${SVG_NS}" `), DAY);
writeFileSync("loseta-R.svg", svg);

// La loseta al centro de un fondo de 1200 × 630, el tamaño de una imagen social.
await sharp({ create: { width: 1200, height: 630, channels: 4, background: "#f7efdf" } })
  .composite([{ input: Buffer.from(svg) }])
  .png()
  .toFile("loseta-R.png");
console.log("loseta-R.svg y loseta-R.png listas");

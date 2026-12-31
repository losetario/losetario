// The same tile, saved to disk: as .svg and as a 1200 × 630 .png.
//
//   node to-files.mjs   →   loseta-R.svg and loseta-R.png in this folder
//
// Needs: npm install losetario@next react react-dom sharp
//
// No JSX: createElement runs in Node as it is. sharp makes the .png.
// Almost no social network accepts SVG.
import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";

const markup = renderToStaticMarkup(createElement(TileSvg, { t: tileById("R"), uid: "r", size: 560 }));
const svg = inlineColors(markup.replace("<svg ", `<svg xmlns="${SVG_NS}" `), DAY);
writeFileSync("loseta-R.svg", svg);

// The tile in the centre of a 1200 × 630 background, the size of a social image.
await sharp({ create: { width: 1200, height: 630, channels: 4, background: "#f7efdf" } })
  .composite([{ input: Buffer.from(svg) }])
  .png()
  .toFile("loseta-R.png");
console.log("loseta-R.svg and loseta-R.png ready");

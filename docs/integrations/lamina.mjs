// Lo que el sitio dibuja con la librería antes de construirse.
//
//   src/styles/generated/tiles.css   los colores de las losetas, de día y de noche
//   public/readme/strip-day.svg      la franja del README, con los colores puestos
//   public/readme/strip-night.svg    la misma, de noche
//   public/og.png                    la imagen social, 1200 × 630 (sharp)
//   public/favicon.svg               el favicon: una loseta
//
// Todo sale de la librería COMPILADA ("losetario"): si el paquete cambia sus
// colores o su dibujo, el sitio cambia con él. Corre al arrancar dev, build y
// check (astro:config:setup), antes de que Starlight lea el CSS.
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { cssVariables, DAY, NIGHT, TileSvg, tileById } from "losetario";
import { standalone } from "../src/lib/standalone.ts";
import { ROAD_STRIP, stripElement } from "../src/lib/strip.ts";

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

/**
 * Los colores de las losetas según el tema del sitio. Starlight marca el tema
 * en <html data-theme>: sin marca (o «dark») es de noche.
 *
 * Las losetas de un ejemplo vivo (.lamina-demo) quedan fuera: ahí mandan los
 * colores que pone el propio ejemplo, que es lo que el ejemplo enseña.
 * .tile-theme-day y .tile-theme-night fijan un tema pase lo que pase.
 */
export function tileCss() {
  const free = ".tile-glyph:not(.lamina-demo *)";
  return [
    "/* Generado por integrations/lamina.mjs desde cssVariables(DAY) y cssVariables(NIGHT). No editar. */",
    `:root ${free} { ${cssVariables(NIGHT)} }`,
    `:root[data-theme='light'] ${free} { ${cssVariables(DAY)} }`,
    `:root[data-theme] .tile-theme-day .tile-glyph { ${cssVariables(DAY)} }`,
    `:root[data-theme] .tile-theme-night .tile-glyph { ${cssVariables(NIGHT)} }`,
    "",
  ].join("\n");
}

/** La imagen social: la franja centrada sobre el pergamino, entre dos reglas navy. */
function ogSvg(stripMarkup) {
  const W = 1200;
  const H = 630;
  const stripW = 1080;
  const stripH = Math.round((stripW * 112) / 608);
  const x = (W - stripW) / 2;
  const y = (H - stripH) / 2;
  const inner = stripMarkup.replace(/<svg[^>]*?>/, (open) =>
    open.replace(/width="[^"]*"/, `width="${stripW}"`).replace(/height="[^"]*"/, `height="${stripH}"`).replace("<svg", `<svg x="${x}" y="${y}"`),
  );
  const rule = (top) => `<rect x="60" y="${top}" width="1080" height="4" fill="#1e3a5f"/><rect x="60" y="${top + 8}" width="1080" height="2" fill="#1e3a5f"/>`;
  return `<svg ${SVG_NS} width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#f7efdf"/>${rule(70)}${rule(H - 80)}${inner}</svg>`;
}

export async function drawAssets(root) {
  const at = (p) => new URL(p, root);
  mkdirSync(at("src/styles/generated/"), { recursive: true });
  mkdirSync(at("public/readme/"), { recursive: true });

  writeFileSync(at("src/styles/generated/tiles.css"), tileCss());

  const strip = renderToStaticMarkup(stripElement({ tiles: ROAD_STRIP, uid: "readme", height: 112, detail: "full" }));
  const day = standalone(strip, DAY);
  writeFileSync(at("public/readme/strip-day.svg"), day);
  writeFileSync(at("public/readme/strip-night.svg"), standalone(strip, NIGHT));

  const og = await sharp(Buffer.from(ogSvg(day)), { density: 144 }).resize(1200, 630).png().toBuffer();
  writeFileSync(at("public/og.png"), og);

  const icon = renderToStaticMarkup(h(TileSvg, { t: tileById("X"), uid: "favicon", size: 64, detail: "micro" }));
  writeFileSync(at("public/favicon.svg"), standalone(icon, DAY));
}

export function lamina() {
  return {
    name: "lamina",
    hooks: {
      "astro:config:setup": async ({ config, logger }) => {
        await drawAssets(config.root);
        logger.info("colores de las losetas, franja del README, og.png y favicon dibujados");
      },
    },
  };
}

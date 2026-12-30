// Lo que el sitio dibuja con la librería antes de construirse.
//
//   src/styles/generated/tiles.css   los colores de las losetas, de día y de noche
//   public/readme/strip-day.svg      la franja del README, con los colores puestos
//   public/readme/strip-night.svg    la misma, de noche
//   public/og.png                    la imagen social, 1200 × 630 (sharp):
//                                    el logo y «losetario» sobre la franja
//   public/logo.svg                  el logo, copia de src/assets/logo.svg
//   public/favicon.svg               el favicon, copia de src/assets/logo-small.svg
//
// Las losetas salen de la librería COMPILADA ("losetario"): si el paquete
// cambia sus colores o su dibujo, el sitio cambia con él. El logo no: es un
// dibujo propio del sitio y vive en src/assets/, en dos tamaños (logo.svg con
// la casa, para 32 px o más; logo-small.svg sin casa y con el camino más
// grueso, para 16 a 32 px). public/logo.svg queda en una URL fija para que el
// README la use. Corre al arrancar dev, build y check (astro:config:setup),
// antes de que Starlight lea el CSS.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { cssVariables, DAY, NIGHT } from "losetario";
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

/** Pone un SVG suelto dentro de otro, en (x, y) y con el tamaño pedido. */
function placed(svg, x, y, width, height) {
  return svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg[^>]*?>/, (open) =>
      open
        .replace(/\s(?:width|height|x|y)="[^"]*"/g, "")
        .replace("<svg", `<svg x="${x}" y="${y}" width="${width}" height="${height}"`),
    )
    .trim();
}

/**
 * La imagen social, sobre el pergamino y entre dos reglas navy:
 *
 *   ═══════════════════════════════════════   regla doble
 *             ▣  losetario                    el logo y la palabra (en trazos)
 *   ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣   la franja de losetas
 *   ═══════════════════════════════════════   regla doble
 *
 * La palabra va en trazos (src/assets/wordmark.svg): sharp dibuja el texto
 * con las fuentes de la máquina, y ahí no está Fraunces.
 */
export function ogSvg(stripMarkup, logo, wordmark) {
  const W = 1200;
  const H = 630;
  const top = 60; // la regla de arriba
  const bottom = H - 70; // la de abajo
  const stripW = 960;
  const stripH = Math.round((stripW * 112) / 608);
  const logoSize = 96;
  const gap = 48; // entre el logo y la franja
  const block = logoSize + gap + stripH;
  const brandY = Math.round(top + 10 + (bottom - top - 10 - block) / 2);
  const stripY = brandY + logoSize + gap;

  // La palabra: alta como el 78 % del logo, centrada con él en vertical.
  const [, , wordVbW, wordVbH] = wordmark.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const wordH = Math.round(logoSize * 0.78);
  const wordW = Math.round((wordH * wordVbW) / wordVbH);
  const between = 28;
  const brandW = logoSize + between + wordW;
  const logoX = Math.round((W - brandW) / 2);
  const wordX = logoX + logoSize + between;
  const wordY = brandY + Math.round((logoSize - wordH) / 2);

  const rule = (y) => `<rect x="60" y="${y}" width="1080" height="4" fill="#1e3a5f"/><rect x="60" y="${y + 8}" width="1080" height="2" fill="#1e3a5f"/>`;
  return [
    `<svg ${SVG_NS} width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="#f7efdf"/>`,
    rule(top),
    rule(bottom),
    placed(logo, logoX, brandY, logoSize, logoSize),
    placed(wordmark, wordX, wordY, wordW, wordH),
    placed(stripMarkup, (W - stripW) / 2, stripY, stripW, stripH),
    "</svg>",
  ].join("");
}

/** La franja del README, sin colores puestos (los pone standalone). */
function readmeStrip() {
  return renderToStaticMarkup(stripElement({ tiles: ROAD_STRIP, uid: "readme", height: 112, detail: "full" }));
}

/**
 * El SVG entero que sharp convierte en og.png: la franja de día, el logo y la
 * palabra de src/assets/. Va aparte para que las pruebas revisen esto mismo.
 */
export function ogSource(root) {
  const at = (p) => new URL(p, root);
  const logo = readFileSync(at("src/assets/logo.svg"), "utf8");
  const wordmark = readFileSync(at("src/assets/wordmark.svg"), "utf8");
  return ogSvg(standalone(readmeStrip(), DAY), logo, wordmark);
}

export async function drawAssets(root) {
  const at = (p) => new URL(p, root);
  mkdirSync(at("src/styles/generated/"), { recursive: true });
  mkdirSync(at("public/readme/"), { recursive: true });

  writeFileSync(at("src/styles/generated/tiles.css"), tileCss());

  const strip = readmeStrip();
  writeFileSync(at("public/readme/strip-day.svg"), standalone(strip, DAY));
  writeFileSync(at("public/readme/strip-night.svg"), standalone(strip, NIGHT));

  copyFileSync(at("src/assets/logo.svg"), at("public/logo.svg"));
  copyFileSync(at("src/assets/logo-small.svg"), at("public/favicon.svg"));

  const og = await sharp(Buffer.from(ogSource(root)), { density: 144 }).resize(1200, 630).png().toBuffer();
  writeFileSync(at("public/og.png"), og);
}

export function lamina() {
  return {
    name: "lamina",
    hooks: {
      "astro:config:setup": async ({ config, logger }) => {
        await drawAssets(config.root);
        logger.info("colores de las losetas, franja del README y og.png dibujados; logo y favicon copiados");
      },
    },
  };
}

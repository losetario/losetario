// Los bloques de código: Monokai, y un ícono por tipo de archivo en el título.
//
//   ┌─[⚛ first-tile.tsx]──────────────┐   el título es el nombre del archivo;
//   │ import { TileSvg } from "…";    │   el ícono sale de su extensión
//   │ …                               │
//   └─────────────────────────────────┘
//
// El tema es uno solo, de día y de noche: Monokai es oscuro y así se ve igual
// en los dos. Tres de sus colores no llegan a 4,5:1 sobre su propio fondo
// (#272822), así que van aclarados lo justo para pasar 5,5:1, que es lo que
// Expressive Code exigiría de todos modos. El resto es el Monokai de siempre.
//
//                   Monokai   aquí      razón sobre #272822
//   texto           #f8f8f2   igual     13,9
//   comentario      #88846f   #a19e8d    5,5   (el original da 3,9)
//   palabra clave   #f92672   #fb6ea1    5,5   (el original da 3,9)
//   tipo, soporte   #66d9ef   igual      9,0
//   texto literal   #e6db74   igual     10,4
//   número          #ae81ff   #b287ff    5,5   (el original da 5,2)
//   función, clase  #a6e22e   igual      9,6
//   parámetro       #fd971f   igual      6,8
//
// scripts/contrast.mjs mide estos colores y la prueba de contraste los cuida.
import { defineEcConfig } from "@astrojs/starlight/expressive-code";
import { s } from "@astrojs/starlight/expressive-code/hast";

const BG = "#272822";
const BAR = "#1e1f1c";
const TEXT = "#f8f8f2";
const COMMENT = "#a19e8d";
const LINE = "#49483e";

const scope = (scopes, foreground, fontStyle) => ({ scope: scopes, settings: { foreground, ...(fontStyle ? { fontStyle } : {}) } });

const monokai = {
  name: "monokai-lamina",
  type: "dark",
  colors: {
    "editor.background": BG,
    "editor.foreground": TEXT,
    "editor.selectionBackground": LINE,
    "editorLineNumber.foreground": COMMENT,
    "titleBar.activeBackground": BAR,
    "titleBar.activeForeground": TEXT,
    "tab.activeBackground": BG,
    "tab.activeForeground": TEXT,
    "tab.inactiveBackground": BAR,
    "editorGroupHeader.tabsBackground": BAR,
    "terminal.background": BG,
    "terminal.foreground": TEXT,
    focusBorder: "#a19e92",
  },
  tokenColors: [
    scope(["comment", "punctuation.definition.comment"], COMMENT),
    scope(["keyword", "keyword.control", "keyword.operator", "storage", "storage.modifier", "entity.name.tag", "punctuation.definition.template-expression"], "#fb6ea1"),
    scope(["storage.type", "support.type", "support.class", "support.function", "support.constant", "entity.name.type", "entity.other.inherited-class"], "#66d9ef", "italic"),
    scope(["string", "string.template", "punctuation.definition.string"], "#e6db74"),
    scope(["constant.numeric", "constant.language", "constant.character", "constant.other"], "#b287ff"),
    scope(["entity.name.function", "meta.function-call entity.name.function", "entity.name.class", "entity.other.attribute-name", "support.class.component"], "#a6e22e"),
    scope(["variable.parameter", "meta.parameters variable"], "#fd971f", "italic"),
    scope(["variable", "variable.other", "meta.definition.variable", "punctuation", "meta.brace"], TEXT),
  ],
};

// ── Íconos de archivo ──────────────────────────────────────────────────
//
// Dibujos propios de 16 × 16, hechos con figuras simples. El átomo dice
// «React»; el cuadro con letras, el lenguaje. Un .tsx lleva el átomo en el
// azul de TypeScript: React y TypeScript a la vez.
//
//   .tsx  átomo azul        .ts   cuadro azul «TS»
//   .jsx  átomo celeste     .js   cuadro amarillo «JS»   (.mjs y .cjs igual)
//   .html ángulos naranjos  .css  cuadro azul con #      .json llaves
//
// Un título que no es un nombre de archivo («Lo que devuelve») va sin ícono.

const letter = (d, color) => s("path", { d, fill: "none", stroke: color, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
const T = "M2.9 7.7H7.3M5.1 7.7V12.9";
const S = "M12.9 8.4C12.2 7.4 9.5 7.3 9.5 8.9C9.5 10.5 13 9.9 13 11.6C13 13.2 10.1 13.2 9.2 12.1";
const J = "M6.6 7.5V11.5C6.6 13.3 3.9 13.3 3.4 11.8";

const atom = (color) => [
  s("g", { fill: "none", stroke: color, "stroke-width": 1 }, [
    s("ellipse", { cx: 8, cy: 8, rx: 7.2, ry: 2.8 }),
    s("ellipse", { cx: 8, cy: 8, rx: 7.2, ry: 2.8, transform: "rotate(60 8 8)" }),
    s("ellipse", { cx: 8, cy: 8, rx: 7.2, ry: 2.8, transform: "rotate(120 8 8)" }),
  ]),
  s("circle", { cx: 8, cy: 8, r: 1.5, fill: color }),
];
const badge = (fill, ink, letters) => [s("rect", { width: 16, height: 16, rx: 2, fill }), ...letters.map((d) => letter(d, ink))];

const ICONS = {
  tsx: { name: "TypeScript con React", draw: () => atom("#4f9fef") },
  jsx: { name: "React", draw: () => atom("#61dafb") },
  ts: { name: "TypeScript", draw: () => badge("#3178c6", "#ffffff", [T, S]) },
  js: { name: "JavaScript", draw: () => badge("#f7df1e", "#201b12", [J, S]) },
  html: { name: "HTML", draw: () => [s("path", { d: "M5.6 4.2L1.8 8L5.6 11.8M10.4 4.2L14.2 8L10.4 11.8", fill: "none", stroke: "#f0883e", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" })] },
  css: { name: "CSS", draw: () => [s("rect", { width: 16, height: 16, rx: 2, fill: "#2f6fb7" }), s("path", { d: "M6.2 3.6L5 12.4M11 3.6L9.8 12.4M3.4 6.4H12.8M3 9.6H12.4", fill: "none", stroke: "#ffffff", "stroke-width": 1.3, "stroke-linecap": "round" })] },
  json: { name: "JSON", draw: () => [s("path", { d: "M6 2.6C4.4 2.6 4.6 4.2 4.6 5.6C4.6 7 3.6 8 2.6 8C3.6 8 4.6 9 4.6 10.4C4.6 11.8 4.4 13.4 6 13.4M10 2.6C11.6 2.6 11.4 4.2 11.4 5.6C11.4 7 12.4 8 13.4 8C12.4 8 11.4 9 11.4 10.4C11.4 11.8 11.6 13.4 10 13.4", fill: "none", stroke: "#e6db74", "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" })] },
};
const SAME_AS = { mjs: "js", cjs: "js", mts: "ts", cts: "ts" };

/** El ícono de un título, o null si el título no es un nombre de archivo. */
export function iconFor(title) {
  const m = /^[\w@./-]+\.([a-z]+)$/.exec((title ?? "").trim());
  if (!m) return null;
  const ext = SAME_AS[m[1]] ?? m[1];
  return ICONS[ext] ? { ext, ...ICONS[ext] } : null;
}

/** Recorre el árbol hasta el <span class="title"> que pone el marco. */
function findTitle(node) {
  if (node.type === "element" && node.tagName === "span" && (node.properties?.className ?? []).includes("title")) return node;
  for (const child of node.children ?? []) {
    const found = findTitle(child);
    if (found) return found;
  }
  return null;
}

/** Plugin: antepone el ícono al título de cada bloque que nombra un archivo. */
function fileIcons() {
  return {
    name: "lamina-iconos-de-archivo",
    baseStyles: `
      .frame .title .lamina-icono {
        width: 1.05em;
        height: 1.05em;
        margin-inline-end: 0.5em;
        vertical-align: -0.16em;
        flex: none;
      }
    `,
    hooks: {
      postprocessRenderedBlock: ({ codeBlock, renderData }) => {
        const icon = iconFor(codeBlock.props.title);
        if (!icon) return;
        const title = findTitle(renderData.blockAst);
        if (!title) return;
        // Adorno: el nombre del archivo ya dice qué es. El lector de pantalla lo salta.
        title.children.unshift(
          s("svg", { className: ["lamina-icono"], viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", "data-archivo": icon.ext }, icon.draw()),
        );
      },
    },
  };
}

// El idioma de cada bloque (el «Copiar», el rótulo de la terminal). En /en/
// salía en español por dos razones:
//
//   1. Starlight saca el idioma del primer tramo de la dirección de la página,
//      y aquí el sitio vive bajo /losetario/: ese tramo nunca es «en». Aquí
//      miramos el tramo que sigue a la base, o la carpeta del archivo.
//   2. Starlight deja sus textos en español como los de por defecto y, para
//      «en», solo pasa los que trae src/content/i18n/en.json. Ese archivo los
//      trae.
const BASE_EN = "/losetario/en/";
const DOCS_EN = "/src/content/docs/en/";

function blockLang({ file }) {
  const where = file.url && file.url.protocol !== "file:" ? file.url.pathname : (file.path ?? "").replace(/\\/g, "/");
  return where.startsWith(BASE_EN) || where.includes(DOCS_EN) ? "en" : "es-CL";
}

export default defineEcConfig({
  themes: [monokai],
  // El marco usa los colores de Monokai, no los de la página: un bloque
  // oscuro con la barra clara de día se vería partido en dos.
  useStarlightUiThemeColors: false,
  plugins: [fileIcons()],
  getBlockLocale: blockLang,
  // Las líneas largas se doblan: un ejemplo se lee entero, sin barra de desplazamiento.
  defaultProps: { wrap: true, preserveIndent: true },
  styleOverrides: {
    borderRadius: "2px",
    borderColor: LINE,
    codeFontFamily: "var(--lamina-mono)",
    uiFontFamily: "var(--lamina-mono)",
    uiFontSize: "0.8125rem",
    codeFontSize: "0.875rem",
    frames: {
      frameBoxShadowCssValue: "none",
      editorActiveTabIndicatorTopColor: "#a6e22e",
      editorActiveTabIndicatorBottomColor: "transparent",
      editorTabBarBorderBottomColor: LINE,
      inlineButtonBorder: "#a19e92",
      inlineButtonForeground: TEXT,
      inlineButtonBackground: BG,
      tooltipSuccessBackground: "#a6e22e",
      tooltipSuccessForeground: "#1e1f1c",
    },
  },
});

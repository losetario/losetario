// El tema de los bloques de código: «La lámina» de día y de noche.
//
// Cada color de sintaxis se midió contra el fondo de su bloque (la
// superficie) y contra el de la página: todos pasan 4,5:1.
//
//                 día (#efe4cf)   noche (#3a2f22)
//   texto         #201b12 13,6    #f4ecd9 11,1
//   comentario    #5f5546  5,8    #bcac91  5,9
//   palabra clave #1e3a5f  9,1    #a9c2de  7,1
//   texto literal #6e3b0f  7,3    #e8b48a  7,0
//   función       #7a2e14  7,5    #f0c27a  7,9
//   número        #2f5e1e  6,1    #b9d38f  7,9
//   atributo      #6b4a12  6,4    #e6cf9a  8,6
//   puntuación    #4a4134  8,0    #d8ccb5  8,2
import { defineEcConfig } from "@astrojs/starlight/expressive-code";

function theme(name, type, c) {
  const scope = (scopes, foreground, fontStyle) => ({ scope: scopes, settings: { foreground, ...(fontStyle ? { fontStyle } : {}) } });
  return {
    name,
    type,
    colors: {
      "editor.background": c.bg,
      "editor.foreground": c.text,
      "editor.selectionBackground": c.selection,
      "editorLineNumber.foreground": c.comment,
      "titleBar.activeBackground": c.bar,
      "titleBar.activeForeground": c.text,
      "tab.activeBackground": c.bg,
      "tab.activeForeground": c.text,
      "tab.inactiveBackground": c.bar,
      "editorGroupHeader.tabsBackground": c.bar,
      "terminal.background": c.bg,
      "terminal.foreground": c.text,
      focusBorder: c.line,
    },
    tokenColors: [
      scope(["comment", "punctuation.definition.comment"], c.comment, "italic"),
      scope(["keyword", "storage", "storage.type", "keyword.control", "keyword.operator.new", "variable.language"], c.keyword),
      scope(["string", "string.template", "punctuation.definition.string"], c.string),
      scope(["entity.name.function", "support.function", "meta.function-call"], c.func),
      scope(["constant.numeric", "constant.language", "constant.other"], c.number),
      scope(["entity.name.tag", "support.class.component", "entity.name.type", "support.type"], c.tag),
      scope(["entity.other.attribute-name"], c.attr),
      scope(["punctuation", "meta.brace", "keyword.operator"], c.punct),
      scope(["variable", "variable.other", "meta.definition.variable"], c.text),
    ],
  };
}

const night = theme("lamina-noche", "dark", {
  bg: "#3a2f22",
  bar: "#2e251b",
  line: "#5b4934",
  selection: "#5b4934",
  text: "#f4ecd9",
  comment: "#bcac91",
  keyword: "#a9c2de",
  string: "#e8b48a",
  func: "#f0c27a",
  number: "#b9d38f",
  tag: "#a9c2de",
  attr: "#e6cf9a",
  punct: "#d8ccb5",
});

const day = theme("lamina-dia", "light", {
  bg: "#efe4cf",
  bar: "#f7efdf",
  line: "#d9c9a5",
  selection: "#d9c9a5",
  text: "#201b12",
  comment: "#5f5546",
  keyword: "#1e3a5f",
  string: "#6e3b0f",
  func: "#7a2e14",
  number: "#2f5e1e",
  tag: "#1e3a5f",
  attr: "#6b4a12",
  punct: "#4a4134",
});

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
  themes: [night, day],
  getBlockLocale: blockLang,
  // Las líneas largas se doblan: un ejemplo se lee entero, sin barra de desplazamiento.
  defaultProps: { wrap: true, preserveIndent: true },
  styleOverrides: {
    borderRadius: "2px",
    borderColor: "var(--lamina-linea)",
    codeFontFamily: "var(--lamina-mono)",
    uiFontFamily: "var(--lamina-serif)",
    codeFontSize: "0.875rem",
    frames: {
      frameBoxShadowCssValue: "none",
      inlineButtonBorder: "var(--lamina-borde-control)",
      inlineButtonForeground: "var(--lamina-tinta)",
      tooltipSuccessBackground: "var(--lamina-titulo)",
      tooltipSuccessForeground: "var(--lamina-fondo)",
    },
  },
});

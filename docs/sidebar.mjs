// La barra lateral entera, según el mapa del sitio.
//
// Cada entrada nombra la página por su slug: en español, Starlight toma la
// etiqueta del título de la página. En inglés la etiqueta va aquí, en
// `translations`, porque la mayoría de las páginas todavía no tiene versión
// en inglés y, sin esto, la barra lateral de /en/ salía en español. Si la
// página falta, el build falla. Por eso cada slug de aquí tiene su página.
//
// Las rutas van en inglés: quedan para siempre y el código ya está en inglés.
// La Galería se arma sola con lo que haya en src/content/docs/gallery/.

const group = (label, en, items, extra = {}) => ({ label, translations: { en }, items, ...extra });

export const sidebar = [
  group("Empezar", "Get started", [
    { slug: "start", translations: { en: "Install" } },
    { slug: "start/first-tile", translations: { en: "Your first tile" } },
    { slug: "start/day-and-night", translations: { en: "Day and night" } },
    { slug: "start/place-a-figure", translations: { en: "Place a figure" } },
  ]),
  group("Guías", "Guides", [
    { slug: "guides", translations: { en: "Guides" } },
    { slug: "guides/nextjs", translations: { en: "Next.js and Server Components" } },
    { slug: "guides/vite", translations: { en: "Vite" } },
    { slug: "guides/svg-as-text", translations: { en: "SVG as text" } },
    { slug: "guides/whole-board", translations: { en: "A whole board" } },
    { slug: "guides/paint-fields", translations: { en: "Paint fields" } },
    { slug: "guides/under-the-pointer", translations: { en: "What is under the pointer" } },
    { slug: "guides/interaction", translations: { en: "Turn and click" } },
    { slug: "guides/themes", translations: { en: "Themes and variables" } },
    { slug: "guides/draw-your-figure", translations: { en: "Draw your own figure" } },
    { slug: "guides/accessibility", translations: { en: "Accessibility: name each tile" } },
    { slug: "guides/carcassonne-lab", translations: { en: "Read Carcassonne Lab games" } },
    { slug: "guides/full-game", translations: { en: "A whole game" } },
  ]),
  group("Galería", "Gallery", [{ autogenerate: { directory: "gallery" } }], { collapsed: true }),
  group("Probar", "Try it", [{ slug: "play", translations: { en: "Try it" } }]),
  group("Referencia", "Reference", [
    { slug: "reference", translations: { en: "Reference" } },
    group("Entradas", "Entry points", [
      { slug: "reference/root", translations: { en: "The package root" } },
      { slug: "reference/tileart", translations: { en: "The tile component" } },
      { slug: "reference/tileback", translations: { en: "The back of a tile" } },
      { slug: "reference/tiles", translations: { en: "The 24 tiles and their edges" } },
      { slug: "reference/spots", translations: { en: "Where each figure goes" } },
      { slug: "reference/fields", translations: { en: "The outline of each field" } },
      { slug: "reference/palette", translations: { en: "Day and night colours" } },
    ]),
    { slug: "reference/markup", translations: { en: "Stable markup" } },
    { slug: "reference/css-variables", translations: { en: "CSS variables" } },
    group("Errores", "Errors", [
      { slug: "reference/errors", translations: { en: "Errors" } },
      { slug: "reference/errors/unknown-tile", translations: { en: "Unknown tile" } },
      { slug: "reference/errors/unknown-field", translations: { en: "Unknown field" } },
      { slug: "reference/errors/missing-color", translations: { en: "Missing colour" } },
    ]),
    { slug: "reference/troubleshooting", translations: { en: "Troubleshooting" } },
  ]),
  group("Cómo está hecho", "How it is made", [
    { slug: "how", translations: { en: "How it is made" } },
    { slug: "how/measure-once", translations: { en: "Measure once, draw from a table" } },
    { slug: "how/anchors", translations: { en: "What anchors guarantee" } },
    { slug: "how/56-and-72", translations: { en: "Why 56 and 72 px" } },
    { slug: "how/village", translations: { en: "The village" } },
    { slug: "how/ids", translations: { en: "Ids that never clash" } },
  ]),
  group("Proyecto", "Project", [
    { slug: "project", translations: { en: "Project" } },
    { slug: "project/provenance", translations: { en: "Where the drawing comes from" } },
    { slug: "project/brand", translations: { en: "Trademarks and no affiliation" } },
    { slug: "project/license", translations: { en: "License and credits" } },
    { slug: "project/security", translations: { en: "Security" } },
    { slug: "project/contributing", translations: { en: "Contributing" } },
    { slug: "project/changelog", translations: { en: "Changes" } },
    { slug: "project/glossary", translations: { en: "Glossary" } },
  ]),
];

// La barra lateral entera, según el mapa del sitio.
//
// Cada entrada nombra la página por su slug: Starlight toma la etiqueta del
// título de la página, en el idioma que se está viendo. Si la página falta,
// el build falla. Por eso cada slug de aquí tiene su página, aunque sea una
// que diga «en construcción».
//
// Las rutas van en inglés: quedan para siempre y el código ya está en inglés.
// La Galería se arma sola con lo que haya en src/content/docs/gallery/.

const group = (label, en, items, extra = {}) => ({ label, translations: { en }, items, ...extra });

export const sidebar = [
  group("Empezar", "Get started", [
    { slug: "start" },
    { slug: "start/first-tile" },
    { slug: "start/day-and-night" },
    { slug: "start/place-a-figure" },
  ]),
  group("Guías", "Guides", [
    { slug: "guides" },
    { slug: "guides/nextjs" },
    { slug: "guides/vite" },
    { slug: "guides/svg-as-text" },
    { slug: "guides/whole-board" },
    { slug: "guides/paint-fields" },
    { slug: "guides/under-the-pointer" },
    { slug: "guides/themes" },
    { slug: "guides/draw-your-figure" },
    { slug: "guides/accessibility" },
    { slug: "guides/carcassonne-lab" },
  ]),
  group("Galería", "Gallery", [{ autogenerate: { directory: "gallery" } }], { collapsed: true }),
  group("Probar", "Try it", [{ slug: "play" }]),
  group("Referencia", "Reference", [
    { slug: "reference" },
    group("Entradas", "Entry points", [
      { slug: "reference/root" },
      { slug: "reference/tileart" },
      { slug: "reference/tileback" },
      { slug: "reference/tiles" },
      { slug: "reference/spots" },
      { slug: "reference/fields" },
      { slug: "reference/palette" },
    ]),
    { slug: "reference/markup" },
    { slug: "reference/css-variables" },
    group("Errores", "Errors", [
      { slug: "reference/errors" },
      { slug: "reference/errors/unknown-tile" },
      { slug: "reference/errors/unknown-field" },
      { slug: "reference/errors/missing-color" },
    ]),
    { slug: "reference/troubleshooting" },
  ]),
  group("Cómo está hecho", "How it is made", [
    { slug: "how" },
    { slug: "how/measure-once" },
    { slug: "how/anchors" },
    { slug: "how/56-and-72" },
    { slug: "how/village" },
    { slug: "how/ids" },
  ]),
  group("Proyecto", "Project", [
    { slug: "project" },
    { slug: "project/provenance" },
    { slug: "project/brand" },
    { slug: "project/license" },
    { slug: "project/security" },
    { slug: "project/contributing" },
    { slug: "project/changelog" },
    { slug: "project/glossary" },
  ]),
];

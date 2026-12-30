// La configuración del sitio de documentación.
//
//   site + base   el sitio vive en https://losetario.github.io/losetario/
//   lamina()      dibuja en el build los colores de las losetas, la franja del
//                 README y la imagen social, y copia el logo y el favicon
//                 desde src/assets/ (ver integrations/)
//   logo          src/assets/logo.svg junto al nombre, en la cabecera
//   starlight     español en la raíz, inglés en /en/, la barra lateral entera
//
// Ningún componente de Starlight se reemplaza: el tema vive en el CSS y el
// pie de cada página lo agrega src/middleware.ts al HTML ya armado.
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import { lamina } from "./integrations/lamina.mjs";
import { sidebar } from "./sidebar.mjs";

export const SITE = "https://losetario.github.io";
export const BASE = "/losetario";

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: "always",
  vite: {
    // El primer ejemplo vive en examples/, fuera de docs/. Desde ahí no hay
    // node_modules con losetario ni react: estos se resuelven desde docs/.
    resolve: { dedupe: ["losetario", "react", "react-dom"] },
  },
  integrations: [
    lamina(),
    starlight({
      title: "losetario",
      // El logo va junto al nombre: alt vacío, porque el nombre ya se lee al lado.
      logo: { src: "./src/assets/logo.svg", alt: "" },
      description: "Las 24 losetas del juego base, dibujadas en SVG por código, con día, noche y el lugar de cada ficha.",
      defaultLocale: "root",
      locales: {
        root: { label: "Español", lang: "es-CL" },
        en: { label: "English", lang: "en" },
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/losetario/losetario" }],
      favicon: "/favicon.svg",
      head: [
        { tag: "meta", attrs: { property: "og:image", content: `${SITE}${BASE}/og.png` } },
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ],
      customCss: [
        // Solo los pesos que pide el CSS: títulos en 600, botones en 700; el
        // texto en 400, su cursiva y 600 (negritas y h4–h6).
        "@fontsource/fraunces/latin-600.css",
        "@fontsource/fraunces/latin-700.css",
        "@fontsource/source-serif-4/latin-400.css",
        "@fontsource/source-serif-4/latin-400-italic.css",
        "@fontsource/source-serif-4/latin-600.css",
        "@fontsource/geist-mono/latin-400.css",
        "@fontsource/geist-mono/latin-500.css",
        "./src/styles/lamina.css",
        "./src/styles/generated/tiles.css",
      ],
      pagefind: true,
      lastUpdated: false,
      credits: false,
      sidebar,
    }),
    react(),
  ],
});

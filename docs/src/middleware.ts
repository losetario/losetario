// El pie de cada página, sin reemplazar componentes de Starlight.
//
// Corre al construir cada página (y en dev): toma el HTML que armó Starlight
// y agrega el pie justo antes de cerrar <main>.
//
//   Proyecto no oficial, sin afiliación con Hans im Glück · GPL-3.0-only ·
//   De dónde sale el dibujo · GitHub
//
// El idioma sale de la ruta: lo que está bajo /en/ va en inglés.
//
// De paso, las tablas y los bloques de código reciben el foco, para que en un
// teléfono se desplacen con el teclado (src/lib/scrollers.ts).
import { defineMiddleware } from "astro:middleware";
import { focusScrollers } from "./lib/scrollers";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const TEXT = {
  es: {
    unofficial: "Proyecto no oficial, sin afiliación con Hans im Glück",
    provenance: "De dónde sale el dibujo",
    prefix: `${BASE}/`,
  },
  en: {
    unofficial: "Unofficial project, not affiliated with Hans im Glück",
    provenance: "Where the drawing comes from",
    prefix: `${BASE}/en/`,
  },
} as const;

export function pie(pathname: string): string {
  const t = pathname.startsWith(`${BASE}/en/`) ? TEXT.en : TEXT.es;
  const dot = '<span aria-hidden="true"> · </span>';
  return (
    `<p class="lamina-pie">${t.unofficial}${dot}` +
    `<a href="${t.prefix}project/license/">GPL-3.0-only</a>${dot}` +
    `<a href="${t.prefix}project/provenance/">${t.provenance}</a>${dot}` +
    `<a href="https://github.com/losetario/losetario">GitHub</a></p>`
  );
}

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!response.headers.get("content-type")?.includes("text/html")) return response;
  const html = await response.text();
  const at = html.lastIndexOf("</main>");
  if (at === -1) return new Response(html, response);
  const out = focusScrollers(html.slice(0, at)) + pie(context.url.pathname) + html.slice(at);
  return new Response(out, { status: response.status, headers: response.headers });
});

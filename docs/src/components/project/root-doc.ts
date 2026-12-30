// Lo que se le hace al HTML de un .md de la raíz antes de ponerlo en una
// página del sitio. El texto no se toca: solo lo que no calza en una página.
//
//   PROVENANCE.md ──▶ Astro lo convierte en HTML (en el build)
//                       │
//                       ▼
//   dropTitle      fuera el primer <h1>: el título ya lo pone la página
//   spanishPart    fuera la mitad en inglés («English below», el <hr>)
//   shiftHeadings  <h2> pasa a <h3>, si la página ya tiene sus <h2> arriba
//   rewriteLinks   «SECURITY.md» lleva a su página; «LICENSE», a GitHub
//   focusTables    una tabla ancha se desplaza: con tabindex se alcanza
//                  con el teclado (axe: scrollable-region-focusable)
//   markEnglish    la cita «In English…» lleva lang="en": un lector de
//                  pantalla la lee con voz inglesa (WCAG 3.1.2)
//
// Funciones puras sobre texto: se prueban en docs/test/project.test.ts.

export const REPO_BLOB = "https://github.com/losetario/losetario/blob/main/";

/** Los .md de la raíz que tienen página propia en /project/. */
export const PAGE_OF: Record<string, string> = {
  "PROVENANCE.md": "provenance/",
  "TRADEMARKS.md": "brand/",
  "NOTICE.md": "license/",
  "SECURITY.md": "security/",
  "CONTRIBUTING.md": "contributing/",
  "CHANGELOG.md": "changelog/",
};

/** Saca el primer <h1> (con lo que traiga dentro), si es lo primero del documento. */
export function dropTitle(html: string): string {
  return html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/, "");
}

/**
 * Deja solo la parte en español de un archivo que trae las dos: corta en el
 * <hr> que va justo antes de un <h1> que dice «English», y borra el aviso
 * «English below». Si no encuentra ese corte, devuelve el HTML entero.
 */
export function spanishPart(html: string): string {
  const cut = html.search(/<hr\s*\/?>\s*<h1[^>]*>(?:(?!<\/h1>)[\s\S])*English(?:(?!<\/h1>)[\s\S])*<\/h1>/);
  const es = cut === -1 ? html : html.slice(0, cut);
  return es.replace(/<p>\s*<em>\s*English below\.?\s*<\/em>\s*<\/p>\s*/, "");
}

/** Baja cada título `by` niveles (h2 → h3 con 1), sin pasar de h6. */
export function shiftHeadings(html: string, by: number): string {
  if (by <= 0) return html;
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/g, (_, slash: string, level: string) => `<${slash}h${Math.min(6, Number(level) + by)}`);
}

/**
 * Los enlaces relativos del .md apuntan a archivos del repositorio, que en
 * el sitio no existen. Los que tienen página propia van a ella; el resto, al
 * archivo en GitHub. Los absolutos y los «#…» quedan como están.
 */
export function rewriteLinks(html: string): string {
  return html.replace(/\shref="([^"]*)"/g, (whole, href: string) => {
    if (href === "" || /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return whole;
    const [path = "", hash = ""] = href.split(/(?=#)/);
    const clean = path.replace(/^\.\//, "");
    const page = PAGE_OF[clean];
    return ` href="${page ? `../${page}${hash}` : `${REPO_BLOB}${clean}${hash}`}"`;
  });
}

/**
 * Starlight deja que una tabla ancha se desplace de lado. Para moverla con el
 * teclado tiene que poder recibir el foco.
 */
export function focusTables(html: string): string {
  return html.replace(/<table(?![^>]*\stabindex=)/g, '<table tabindex="0"');
}

/**
 * El resumen en inglés de PROVENANCE.md: la primera cita (<blockquote>) que
 * empieza con «In English». Sin ella, null.
 */
export function englishSummary(html: string): string | null {
  for (const m of html.matchAll(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g)) {
    const inner = m[1]!;
    if (/^\s*<p>\s*(?:<strong>)?\s*In English/.test(inner)) return inner.trim();
  }
  return null;
}

/**
 * Marca con lang="en" cada cita que empieza con «In English» (la misma que
 * reconoce englishSummary). Si la cita ya trae lang, no se toca.
 */
export function markEnglish(html: string): string {
  return html.replace(/<blockquote(?![^>]*\slang=)([^>]*)>(\s*<p>\s*(?:<strong>)?\s*In English)/g, '<blockquote lang="en"$1>$2');
}

export type RootDocOptions = {
  /** Quedarse solo con la parte en español. */
  spanishOnly?: boolean;
  /** Cuántos niveles bajar los títulos. */
  shift?: number;
};

/** Todo junto, en el orden de arriba. */
export function prepare(html: string, { spanishOnly = false, shift = 0 }: RootDocOptions = {}): string {
  let out = dropTitle(html);
  if (spanishOnly) out = spanishPart(out);
  out = shiftHeadings(out, shift);
  return markEnglish(focusTables(rewriteLinks(out)));
}

// Lo que se desplaza de lado tiene que alcanzarse con el teclado.
//
// En un teléfono, una tabla de Markdown o un diagrama en un bloque de código
// no caben: Starlight y Expressive Code los dejan desplazarse, pero sin foco
// no se mueven con las flechas (axe: scrollable-region-focusable, WCAG 2.1.1).
//
//   <table>                      ──▶ <table tabindex="0">
//   <pre class="wrap" …>         ──▶ <pre class="wrap" tabindex="0" …>
//
// Lo que ya trae tabindex no se toca. La tabla de variables de color tampoco:
// va dentro de su propio marco con foco (ColorTable), y dos paradas para la
// misma tabla sobran.
export function focusScrollers(html: string): string {
  return html
    .replace(/<table(?![^>]*\stabindex=)(?![^>]*class="ref-colores")(?=[\s>])/g, '<table tabindex="0"')
    .replace(/<pre(?![^>]*\stabindex=)(?=[\s>])/g, '<pre tabindex="0"');
}

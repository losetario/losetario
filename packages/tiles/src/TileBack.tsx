// El reverso de una loseta, dibujado por nosotros con código (viene del primer
// prototipo del proyecto; 0.4 no lo tocó, la torre es la de 0.2, PROVENANCE.md §4): gris, con filete doble, volutas y una torre. Es la bolsa.
// Los colores van como atributos porque los lectores de EPUB no leen
// variables CSS dentro de un SVG.
const INK = "#2a241c";

/**
 * La torre del reverso. Tres almenas, dos troneras y la puerta en arco:
 *
 *        33   40  46  54  60   67
 *     29 ┌────┐   ┌───┐   ┌────┐
 *     36 │    └───┘   └───┘    │
 *        │                     │
 *     59 │       ╭─────╮       │   ← el arco (radio 7) parte aquí
 *     71 └───────┘     └───────┘
 *                43    57
 */
export const TOWER = "M33 71 V29 H40 V36 H46 V29 H54 V36 H60 V29 H67 V71 H57 V59 A7 7 0 0 0 43 59 V71 Z";

export function TileBack({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="96" height="96" rx="7" fill="#c9c6bd" stroke={INK} strokeWidth="3" />
      <g fill="none" stroke={INK} strokeLinecap="round">
        <rect x="8" y="8" width="84" height="84" rx="3" strokeWidth="2" />
        <rect x="12" y="12" width="76" height="76" rx="2" strokeWidth="1" />
        <path d="M16 30 C16 18 28 16 30 24 C31 29 25 30 24 26" strokeWidth="2.5" />
        <path d="M84 70 C84 82 72 84 70 76 C69 71 75 70 76 74" strokeWidth="2.5" />
        <path d="M70 16 C80 16 84 22 84 30" strokeWidth="2.5" />
        <path d="M30 84 C20 84 16 78 16 70" strokeWidth="2.5" />
      </g>
      {/* Una torre y no una letra: al lado de las opciones A, B y C de un ejercicio, la "C" se leía como una opción más. */}
      {/* Va centrada (de 29 a 71 de alto, de 33 a 67 de ancho) y deja 2 unidades o más de aire a las volutas de las esquinas. */}
      <path d={TOWER} fill={INK} />
    </svg>
  );
}

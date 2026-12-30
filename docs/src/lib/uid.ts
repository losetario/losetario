// Un uid distinto para cada loseta que se dibuja en el build.
//
// Dos losetas con el mismo uid en una página comparten los id de sus
// recortes, y una sale recortada con la forma de la otra. El contador es del
// módulo, así que no se repite en todo el build: tampoco dentro de una página.
//
//   uid()        → "lam-1", "lam-2", …
//   uid("tira")  → "tira-3"
let next = 0;

export function uid(prefix = "lam"): string {
  next += 1;
  return `${prefix}-${next}`;
}

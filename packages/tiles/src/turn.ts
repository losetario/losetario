// El giro de una loseta: 0, 90, 180 o 270 grados, en sentido horario.
//
// Vive aparte y no importa nada, para que lo puedan usar tanto los datos
// (tiles.ts) como la geometría (paths.ts) sin importarse entre ellos.
//
// Por qué existe toTurn: de afuera llega cualquier cosa. Una repetición trae
// el giro como cuartos de vuelta, una URL lo trae como texto ("90"), una
// resta deja -90 y una suma deja 450. Si cada función lo entendiera a su
// manera, la loseta saldría mitad girada y el meeple quedaría en otro lado:
//
//      lo que llega        toTurn
//      ────────────        ──────
//        -90          →     270      (un cuarto de vuelta hacia atrás)
//        360, 720     →       0
//        450          →      90
//       "90" (texto)  →      90
//        88           →      90      (al cuarto de vuelta más cercano)
//        NaN, "abc"   →       0      (no se entiende: sin girar)
//        Symbol(), {} →       0      (tampoco: nunca lanza)
//
// Todo lo que el paquete recibe de afuera pasa por aquí antes de dibujar, de
// buscar un meeple o de guardar algo en memoria. Así el dibujo, el punto del
// meeple y el campo pintado hablan siempre del mismo giro.

export type Turn = 0 | 90 | 180 | 270;

export const TURNS: readonly Turn[] = [0, 90, 180, 270];

/** El giro válido (0, 90, 180 o 270) que corresponde a cualquier cosa que llegue como giro. */
export function toTurn(degrees: unknown): Turn {
  // El caso de siempre, sin cuentas: ya es un giro válido. (El 0 se devuelve
  // escrito, no el que llegó: -0 también es "sin girar" y tiene que salir 0.)
  if (degrees === 0) return 0;
  if (degrees === 90 || degrees === 180 || degrees === 270) return degrees;
  let quarters: number;
  try {
    quarters = Math.round(Number(degrees) / 90);
  } catch {
    // Un Symbol, o un objeto que no se deja convertir en número: no se entiende
    return 0;
  }
  if (!Number.isFinite(quarters)) return 0;
  return ((((quarters % 4) + 4) % 4) * 90) as Turn;
}

/**
 * Los grados de un giro que llega en cuartos de vuelta, que es como lo guardan
 * el motor del juego y las repeticiones (0, 1, 2 o 3). Igual que toTurn, no
 * lanza nunca: lo que no se entiende vale "sin girar".
 *
 *      lo que llega              grados
 *      ────────────              ──────
 *        1, "1", 1n         →      90
 *        -1                 →     -90     (toTurn lo deja en 270)
 *        NaN, {}, Symbol()  →       0
 *
 * Existe porque la cuenta se hace ANTES de llegar a toTurn: `giro * 90` con
 * un Symbol o un BigInt revienta ahí mismo, y toTurn ya no alcanza a salvarlo.
 */
export function quartersToDegrees(quarters: unknown): number {
  try {
    const degrees = Number(quarters) * 90;
    return Number.isFinite(degrees) ? degrees : 0;
  } catch {
    return 0;
  }
}

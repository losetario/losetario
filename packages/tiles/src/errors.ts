// Los errores que ve quien usa el paquete: siempre un TilesError con su código.
//
// Solo tres cosas que hace quien llama pueden hacer fallar al paquete, y cada
// una tiene su código. El código es lo estable: el texto del mensaje puede
// cambiar entre versiones, así que para decidir qué pasó se mira `error.code`,
// nunca el mensaje.
//
//   código          cuándo                                  quién lo lanza
//   unknown-tile    una letra que no es loseta (A–X)        tileById, layoutOf, fieldPath
//   unknown-field   un campo que esa loseta no tiene        fieldPath
//   missing-color   falta un color al escribirlos en el SVG inlineColors
//
// El mensaje va en inglés, corto, y termina con la dirección de la página que
// explica ese error. Esa dirección es contrato desde 1.0 (va bajo /en/ porque
// el mensaje está en inglés):
//
//   Unknown tile "Z": tiles go from A to X. https://losetario.github.io/losetario/en/reference/errors/unknown-tile/
//
// Lo demás que puede fallar por dentro (un trazo que no se sabe leer, una
// loseta del catálogo que no calza con su grilla) es una falla del dibujo, no
// un error de uso: esos siguen siendo un Error común.

/** Los códigos de error, uno por cada cosa que quien llama puede hacer mal. */
export type TilesErrorCode = "unknown-tile" | "unknown-field" | "missing-color";

/** Donde vive la página de cada código: se le agrega `<código>/`. */
export const ERRORS_URL = "https://losetario.github.io/losetario/en/reference/errors/";

/** La dirección de la página que explica un código de error. */
export const errorUrl = (code: TilesErrorCode): string => `${ERRORS_URL}${code}/`;

/**
 * Un error de uso del paquete. `instanceof TilesError` e `instanceof Error`
 * funcionan los dos; lo que hay que leer es `code`.
 *
 *   try { tileById(letra) } catch (error) {
 *     if (error instanceof TilesError && error.code === "unknown-tile") …
 *   }
 */
export class TilesError extends Error {
  override readonly name = "TilesError";
  readonly code: TilesErrorCode;

  /** `detail` es la frase corta (en inglés) que nombra el dato malo; la dirección se agrega sola. */
  constructor(code: TilesErrorCode, detail: string) {
    super(`${detail} ${errorUrl(code)}`);
    this.code = code;
  }
}

import { vi } from "vitest";

// Algunas pruebas de este paquete son lentas a propósito: no se fían de la
// tabla guardada (baked.ts) y vuelven a medir el dibujo entero, las 24 losetas
// en sus cuatro giros, celda por celda.
//
//   dónde corre                                  la prueba más lenta
//   el paquete solo (pnpm test)                  ~10 s
//   la raíz del repo, con cobertura              hasta 36 s en un computador ocupado
//   el CI (2 núcleos, con cobertura)             más todavía
//
// La raíz del repo da 20 s por prueba (su vitest.config.ts) y no lee el
// vitest.config.ts de este paquete: ahí estas pruebas se cortaban a medio
// medir. Por eso el plazo se declara en el propio archivo de prueba, que es lo
// único que vale igual en los dos lados.

/** El plazo de una prueba que vuelve a medir el dibujo. Holgado: solo importa si algo se cuelga. */
export const SLOW_TEST_MS = 180_000;

/**
 * Da ese plazo a todas las pruebas del archivo que la llama. Hay que llamarla
 * arriba, antes del primer `describe`: vitest lee el plazo al definir cada
 * prueba, y lo devuelve a su valor al terminar el archivo.
 */
export const allowSlowTests = (): void => vi.setConfig({ testTimeout: SLOW_TEST_MS });

// Lo que TileArt necesita para pintar campos y armar sus ids, sin React.
//
// Pintar un campo es recortar un cuadrado de color con la forma del campo:
//
//   <clipPath id="bt-UID-F3"> el contorno del campo F3, ya girado </clipPath>
//   <rect … fill="…" clip-path="url(#bt-UID-F3)" />
//
// Por eso aquí viven cuatro cosas:
//
//   tileUid        el uid limpio: lo que va en los id y en los url(#…)
//   fieldLabels    qué campos tiene de verdad la loseta (F1, F2…)
//   usableTints    de los campos que te pidieron pintar, los que se pueden
//   tintPathOf     el contorno girado de un campo, guardado para no rehacerlo
import { fieldPath } from "./fields";
import { turnPath } from "./paths";
import { layoutOf, toTurn, type BaseTile, type Turn } from "./tiles";
import type { FieldTint } from "./TileArt";

/**
 * El uid tal como queda en los id del SVG. Es el único lugar donde se limpia;
 * los id y los url salen siempre de aquí, así que siempre calzan.
 *
 * Dos cosas pueden salir mal con un uid cualquiera, y aquí se evitan las dos:
 *
 * 1. Un espacio, un paréntesis o una comilla rompen `url(#…)`. Todo lo que no
 *    sea letra, número o guion se escribe como su código entre guiones bajos.
 *    El guion bajo también, para que dos uid distintos nunca queden iguales:
 *
 *      "mesa 7"   →  "mesa_20_7"         "a b"  →  "a_20_b"
 *      "mesa_7"   →  "mesa_5f_7"         "a_b"  →  "a_5f_b"   (antes los dos daban "a_b")
 *
 * 2. El recorte de un campo se llama `bt-<uid>-F3`. Una loseta cuyo uid
 *    terminara justo en "-F3" tendría de recorte principal `bt-x-F3`, el mismo
 *    id que el campo F3 de la loseta "x". A ese uid se le agrega un guion bajo
 *    al final. No choca con ningún otro uid limpio, aunque alguno también
 *    termine en guion bajo: los códigos del punto 1 traen siempre dos ("_20_"),
 *    así que un uid limpio tiene una cantidad par, y con el agregado queda impar.
 *
 *      loseta "x",     campo F3  →  bt-x-F3
 *      loseta "x-F3",  principal →  bt-x-F3_       (ya no chocan)
 *      loseta "x-F3 ", principal →  bt-x-F3_20_    (dos guiones bajos: es otra)
 *
 * Un uid normal ("12", "t0-3--2", "D-4") queda tal cual: los id que ya leen
 * otros (quien lee el SVG como texto reconoce `bt-<número>-F<n>`) no cambian.
 */
export function tileUid(uid: string): string {
  const clean = String(uid).replace(/[^A-Za-z0-9-]/g, (char) => `_${char.charCodeAt(0).toString(16)}_`);
  return /-F\d+$/.test(clean) ? `${clean}_` : clean;
}

const LABELS = new WeakMap<BaseTile, ReadonlySet<string>>();

/**
 * Los campos de la loseta: las etiquetas de la grilla que empiezan con F.
 * Se leen sin girar porque girar la loseta mueve los campos, pero no les
 * cambia el nombre (F3 sigue siendo F3 en los cuatro giros).
 */
export function fieldLabels(t: BaseTile): ReadonlySet<string> {
  let labels = LABELS.get(t);
  if (!labels) {
    labels = new Set(layoutOf(t.id, 0).flat().filter((cell) => cell[0] === "F"));
    LABELS.set(t, labels);
  }
  return labels;
}

/**
 * Los tints que de verdad se dibujan, en el mismo orden en que llegaron.
 *
 * - Una etiqueta que no es campo de esta loseta se salta: antes rompía el
 *   render (losetas de varios campos) o pintaba la loseta entera (las de uno).
 * - Si dos tints traen la misma etiqueta, gana el primero: dos clipPath con el
 *   mismo id dejarían al navegador eligiendo cuál usar.
 *
 * Si no hay nada que descartar, devuelve la misma lista (sin copiarla).
 */
export function usableTints(t: BaseTile, tints: readonly FieldTint[]): readonly FieldTint[] {
  if (tints.length === 0) return tints;
  const labels = fieldLabels(t);
  const seen = new Set<string>();
  let clean = true;
  for (const { label } of tints) {
    if (!labels.has(label) || seen.has(label)) {
      clean = false;
      break;
    }
    seen.add(label);
  }
  if (clean) return tints;
  seen.clear();
  return tints.filter(({ label }) => {
    if (!labels.has(label) || seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}

const FIELD_PATHS = new WeakMap<BaseTile, Map<string, string | null>>();

/**
 * El contorno del campo `label` con la loseta girada, o null si la loseta no
 * tiene ese campo. Se calcula una vez por (loseta, giro, campo).
 *
 * La clave es el objeto loseta y no su letra: si alguien arma una loseta
 * propia con la misma letra, no le toca el dibujo guardado de la otra.
 *
 * Solo se guarda lo que es un campo de la loseta. La etiqueta la manda quien
 * llama (viene en `tints`), así que guardar también las que no existen dejaría
 * crecer la tabla sin fin con etiquetas inventadas. Así el tope es fijo:
 *
 *   por loseta:  4 giros × sus campos   (la X tiene 4 campos: 16 entradas, el máximo)
 *   "F9", "toString", "C1"…  →  null, sin anotar nada
 */
export function tintPathOf(t: BaseTile, anyTurn: Turn, label: string): string | null {
  // Lo que no es campo de esta loseta no se calcula ni se guarda.
  if (!fieldLabels(t).has(label)) return null;
  // El giro se limpia antes de armar la clave: -90, 450 o un "90" de texto son un giro válido, no una entrada nueva.
  const turn = toTurn(anyTurn);
  let byKey = FIELD_PATHS.get(t);
  if (!byKey) {
    byKey = new Map();
    FIELD_PATHS.set(t, byKey);
  }
  const key = `${turn} ${label}`;
  let path = byKey.get(key);
  if (path === undefined) {
    // fields.ts lanza si no encuentra el campo. Con la etiqueta ya revisada
    // no debería pasar; si pasa (otra versión de fields.ts), el campo no se
    // pinta y la loseta se dibuja igual.
    try {
      path = turnPath(fieldPath(t.id, label), turn);
    } catch {
      path = null;
    }
    byKey.set(key, path);
  }
  return path;
}

/**
 * Cuántas entradas guarda la tabla de contornos para esa loseta. Solo para
 * las pruebas del tope: no sale por ninguna puerta del paquete.
 */
export const tintPathsCachedFor = (t: BaseTile): number => FIELD_PATHS.get(t)?.size ?? 0;

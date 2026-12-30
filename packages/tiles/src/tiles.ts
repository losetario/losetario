// SPDX-License-Identifier: GPL-3.0-only
// Copyright © 2026 Jc Ayala. Licencia y créditos (la tabla LAB_LAYOUT es de
// Carcassonne Lab): LICENSE y NOTICE.md de este paquete.
//
// Las 24 losetas del juego base de Carcassonne (72 fichas), como datos.
//
// Cada loseta se describe dos veces, con dos fines:
//
//   edges   N, E, S, O: qué hay en cada lado. Sirve para ver si encaja.
//   dibujo  ciudades, caminos, escudo… en 100×100. Lo dibuja TileArt.
//   layout  una grilla 5×5 de elementos (C ciudad, R camino, F campo,
//           M monasterio, X cruce) para unir ciudades, caminos y campos
//           entre losetas y contar puntos (eso lo hace el motor del juego,
//           no este paquete).
//
// El layout y los tipos 1–24 son los de la especificación pública del
// formato de Carcassonne Lab (docs/game-url-format.md del repo
// DavidEGx/carcassonne-lab, GPL-3.0-only; el crédito está en NOTICE.md y
// por esa tabla el paquete entero usa su misma licencia). Así una
// repetición de duelo se lee con fromLab, que solo pasa tipo y giro de Lab
// a nuestra letra y nuestro giro. El dibujo sale del código: no trae
// imágenes del juego (de dónde sale cada forma, en PROVENANCE.md).

import { TilesError } from "./errors";
import { steps, trace, turnPath, type Pt } from "./paths";
import { quartersToDegrees, toTurn, TURNS, type Turn } from "./turn";

// El giro vive en turn.ts; se sigue exportando desde aquí, como siempre.
export { toTurn, TURNS, type Turn };
// El error de uso vive en errors.ts y sale por la misma puerta que las losetas.
export { TilesError };
export type TileId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M" | "N" | "O" | "P" | "Q" | "R" | "S" | "T" | "U" | "V" | "W" | "X";

export type Edge = "ciudad" | "camino" | "campo";
export type Side = "N" | "E" | "S" | "W";

export type City =
  // Un lado. `depth`: cuánto entra en la loseta por el medio (CAP_DEPTH si no se dice). Ninguna
  // loseta del catálogo lo cambia: queda para quien arme una loseta a mano.
  | { kind: "cap"; side: Side; depth?: number }
  | { kind: "twin"; side: "N" | "W" } // las dos ciudades de la I: cada una de un lado, y se tocan en la esquina
  | { kind: "corner"; sides: "NW" | "NE" } // dos lados contiguos, unidos
  | { kind: "band" } // E y W unidos por el centro
  | { kind: "three" } // N, E y W
  | { kind: "full" };

/**
 * Una loseta del catálogo.
 *
 * Lo que se promete (API) es `id`, `count`, `edges`, `monastery`, `hasShield`
 * y `hasCity`. Lo demás es la geometría con que se dibuja, y esa puede
 * rehacerse:
 *
 *   API            id  count  edges  monastery  hasShield  hasCity
 *   forma libre    cities  shield        (para saber si hay: hasCity, hasShield;
 *                                        shield es solo una marca desde el dibujo 0.4)
 *   interno        roads  junction  hub  (nadie de afuera los lee)
 *
 * Los internos llevan la marca de interno de TSDoc en su propio comentario.
 * Ojo: esa marca no se nombra en este comentario. `stripInternal` borra del
 * .d.ts cualquier declaración cuyo comentario la contenga, aunque sea de
 * pasada, y se llevaría el tipo entero.
 */
export type BaseTile = {
  id: TileId; // letra de la tabla de reglas (A–X)
  count: number;
  edges: [Edge, Edge, Edge, Edge]; // N, E, S, W
  /** ¿Lleva escudo? Sale de los datos al armar BASE_TILES (hay `shield`), no se escribe a mano. */
  hasShield: boolean;
  /** ¿Tiene alguna ciudad? Sale de los datos al armar BASE_TILES (hay `cities`), no se escribe a mano. */
  hasCity: boolean;
  /**
   * Las ciudades, como se dibujan. Su forma puede cambiar en una versión
   * menor: para saber si la loseta tiene ciudad, usa `hasCity`.
   */
  cities?: City[];
  /**
   * La marca de que la loseta lleva escudo, escrita a mano. Dónde va no se
   * escribe: lo decide una regla del dibujo (fixtures.ts, `shieldAt`). Hasta
   * la versión 0.3 era su punto, `{ x, y }`. Su forma puede cambiar en una
   * versión menor: para saber si la loseta lleva escudo, usa `hasShield`.
   */
  shield?: true;
  /** @internal Los trazos de los caminos en 100×100. Solo para dibujar; puede cambiar sin aviso. */
  roads?: string[];
  monastery?: boolean;
  /** @internal Caserío donde terminan los caminos. Solo para dibujar; puede cambiar sin aviso. */
  junction?: boolean;
  /** @internal Dónde se juntan los caminos, si no es el centro. Solo para dibujar; puede cambiar sin aviso. */
  hub?: readonly [x: number, y: number];
};

// El dibujo de murallas y caminos se arma sobre la retícula de 10 (las
// líneas 0, 10, 20… 100): los extremos y los puntos de control de cada curva
// caen en ella. Son los bordes y los centros de las celdas de la grilla 5×5,
// así que el dibujo y la grilla comparten esqueleto. Las excepciones van
// escritas donde están; la grande son los caminos de la L, la W, la X, la V,
// la J y la K, que son los trazos de 0.3 repuestos tal cual (más abajo, en
// los caminos).
//
// Por dónde pasa cada muralla lo decide la grilla, con una sola regla para
// todas las clases de ciudad (docs/bitacora-0.4.md, «murallas-y-caminos»):
//
//   1. todo centro de celda que no es ciudad queda fuera, a 6,7 o más de la
//      muralla (lo que colgaba la cara de piedra: WALL.face + WALL.faceWidth / 2).
//      Desde la etapa «ubicación» la muralla mide por el módulo y su cara cuelga
//      5,6: las curvas elegidas con 6,7 siguen cumpliendo, con más aire, y no se
//      volvieron a elegir (docs/bitacora-0.4.md)
//   2. entre esos candidatos, el que deja más centros de ciudad adentro
//   3. si empatan, el que deja más aire al centro más apretado
//
// La lista no sabe si la ficha cabe. Por eso se toma el primero de ella con
// el que pasan las pruebas duras del paquete: que cada campo se vea de una
// pieza y sin angosturas (fields.test.ts), que ninguna ficha tape ni roce lo
// construido (spots.test.ts) y que toda ciudad tenga sus casas adentro
// (tile-art.test.ts). Un trinquete (un tope pegado al peor caso de antes) no
// decide solo. Hay una excepción, y es la de la banda: ahí la que sigue en la
// lista pasa las pruebas duras, pero deja un granjero de verdad mal (ver la
// banda, más abajo). La retícula de 5 se usa solo si en la de 10 falla una
// prueba de topología, punto por punto, y queda anotada en la bitácora.
// Esta forma de cerrar la lista (el paso 4 de R2) no estaba en el brief: la
// propuso la etapa murallas-y-caminos, quien dirige la aprobó y entró al brief
// como agregado fechado (§11). Desde la etapa caminos-y-esquina también se
// cuentan como pruebas duras que todo centro de celda F se dibuje como campo
// (drawn.test.ts) y que todo camino cruce el borde en ángulo recto
// (tiles.test.ts).
//
// Ningún punto de control va sobre el borde de la loseta (0 o 100).

/** Un trazo pasado por una simetría punto a punto (espejo o giro), en formato compacto. */
const mapPath = (d: string, f: (point: Pt) => Pt): string => trace(steps(d).map(({ cmd, pts }) => ({ cmd, pts: pts.map(f) })));

// Ciudad de un lado: una cuadrática pareja de esquina a esquina. Su control
// está en (50, 45), así que por el medio entra 22,5:
//
//      (0,0) ────────────────────── (100,0)
//        ╲▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒╱
//          ╲▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒╱        ← la muralla llega a y = 22,5
//            ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾          cara de piedra hasta y = 29,2
//       ·  (30)    ·  (50)  ·    (70)  ·   ← la fila 2 de la grilla (y = 30) es campo
//
// Es el único control de regla propia fuera de la retícula de 10 (los trazos
// de 0.3 de los caminos son otra excepción, más abajo), y va en la de 5 (R1 del
// brief, con su razón en la bitácora). La regla de arriba da primero el
// control en 40 (hondo 20), pero con él fallan tres pruebas duras: el campo
// de arriba de la L a 180° queda con un paso de 2,2 (pide 4, y es una prueba
// de topología, la que abre la retícula de 5), el alcance del caballero de la
// D a 90° roza 2,8 de lo construido y a la D le caben 3 casas (pide 4). En 50 la cara de piedra taparía el
// centro (50, 30), que es campo. 45 es lo más hondo que deja ese centro libre
// (22,5 + 6,7 = 29,2; con la cara de la etapa «ubicación», 22,5 + 5,6 = 28,1). Los centros de las dos celdas de esquina, (10, 10) y
// (90, 10), quedan bajo la muralla: ninguna cuadrática de esquina a esquina
// que deje la fila 2 al campo los alcanza. La misma curva en D, E, H, J, K y
// L, con camino o sin él.
//
// Queda cerca de 0.2, y se dice: 0.2 tenía hondo 22 en la D (esta curva queda
// a 0,29 de media y 0,5 de máxima de aquella) y hondo 24 en la L y en el sur
// de la H (a 0,87 de media y 1,5 de máxima). Las dos bajo el umbral de 2 de
// la alarma del brief (§7). La lleva ahí la cuenta de arriba, no esos números:
// bitácora, «murallas-y-caminos» y «cierre: alarma de parecido».
export const CAP_DEPTH = 22.5;

/** Cuánto hay que girar una pieza anotada mirando al norte para que mire a cada lado. */
export const SIDE_TURN: Readonly<Record<Side, Turn>> = { N: 0, E: 90, S: 180, W: 270 };

/** La muralla de una ciudad de un lado como si mirara al norte: de la esquina (0, 0) a la (100, 0). */
export function capWall(depth: number = CAP_DEPTH): string {
  // Una curva pareja llega, por el medio, a la mitad de su punto de control
  return `M0 0Q50 ${2 * depth} 100 0`;
}

/** El contorno de una ciudad de un lado: su muralla y, para cerrar, el borde de la loseta. */
export function capPath(side: Side, depth: number = CAP_DEPTH): string {
  return turnPath(`${capWall(depth)}Z`, SIDE_TURN[side]);
}

// La ciudad de tres lados (Q, R, S, T): una cuadrática de la esquina (0, 100)
// a la (100, 100) con control en (50, 10). Llega a y = 55 por el medio.
//
//      ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
//      ▒▒▒▒▒▒▒▒╭────╮▒▒▒▒▒▒▒     ← y = 55: así el centro (50, 70), que es campo,
//      ▒▒▒▒╭───╯    ╰───╮▒▒▒▒       queda a 6,7 o más de la muralla (hoy su cara cuelga 5,6)
//      ▒▒╭─╯   pasto    ╰─╮▒▒
//      ╭─╯                ╰─╮
//
// El precio: los centros (30, 70), (70, 70), (10, 90) y (90, 90), que la
// grilla da a la ciudad, quedan del lado del campo. Con el control en 20 el
// precio es el mismo y el centro más apretado queda con menos aire (3,3
// contra 5).
/** Hasta dónde baja, por el medio, la ciudad de tres lados. */
export const SOUTH_FIELD_TOP = 55;
const SOUTH = 2 * SOUTH_FIELD_TOP - 100; // el control de esa curva
/** Esa muralla, de oeste a este. */
export const SOUTH_WALL = `M0 100 Q50 ${SOUTH} 100 100`;

// La ciudad que cruza (F, G): dos cuadráticas, la del norte y su espejo en el
// sur. Control en (50, 60): cada una entra 30 por el medio.
//
//      · ╲ ·   ·   · ╱ ·    ← fila 1: campo al medio; las esquinas quedan del lado del campo
//      ▒▒▒╲_______╱▒▒▒       muralla norte, y = 30 al medio (pasa por el centro (50, 30))
//      ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
//      ▒▒▒╱‾‾‾‾‾‾‾╲▒▒▒       muralla sur, y = 70 al medio
//      · ╱ ·   ·   · ╲ ·
//
// La regla de arriba da primero el control en 50 (hondo 25), que deja dentro
// los centros de esquina. Con él pasan todas las pruebas duras (las torres
// caben en el marco, porque postOn las corre, y el campo no tiene
// angosturas), pero el granjero del campo chico de arriba queda de verdad
// mal: en la F a 0°, 58,5 de su figura (el 23 %) caen sobre la muralla, y lo
// mismo en los otros giros y en la G. Esa es la única razón para no quedarse
// con 50, y es la excepción de la que habla la regla de arriba. El siguiente
// de la lista es 60. Es el mismo número que tenía 0.2: no sale de ahí, sale
// de esta regla (ver la bitácora). El precio: los cuatro centros de esquina y
// los dos del medio, (50, 30) y (50, 70), quedan sobre la muralla o del lado
// del campo.
/** Cuánto entra por el medio cada muralla de la ciudad que cruza. */
export const BAND_DEPTH = 30;
/** La muralla del campo del norte de la ciudad que cruza (F, G). */
export const NORTH_WALL = capWall(BAND_DEPTH);
/** La del campo del sur: el espejo exacto de la del norte. */
export const BAND_SOUTH_WALL = mapPath(NORTH_WALL, ([x, y]) => [x, 100 - y]);

// Las ciudades de esquina: una cúbica de esquina a esquina, con sus dos
// controles en (90, 20) y (20, 90), espejo uno del otro por el eje de la
// esquina (la diagonal que va de (0, 0) a (100, 100)). La de N y E (M, N) es el
// espejo exacto de la de N y O (O, P): una sola curva.
//
//    N y O (O, P)                  N y E (M, N): el espejo
//    ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒╱ (100,0)    (0,0) ╲▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
//    ▒▒▒▒▒▒▒▒▒▒▒▒▒│                      │▒▒▒▒▒▒▒▒▒▒▒▒▒
//    ▒▒▒▒▒▒▒▒▒▒▒▒╱  · campo        campo · ╲▒▒▒▒▒▒▒▒▒▒▒▒
//    ▒▒▒▒▒▒▒▒▒╱      la muralla pasa por      ╲▒▒▒▒▒▒▒▒▒
//    ▒▒▒▒╱─────      (53,75; 53,75)              ─────╲▒▒▒▒
//    (0,100)                                       (100,100)
//
// La grilla da a la ciudad las celdas con fila + columna ≤ 4 (el centro de la
// loseta incluido) y al campo las de 5 o más. La regla de arriba pone primero
// las ocho cúbicas que se abultan hacia el campo y dejan dentro los cinco
// centros de la diagonal; de ellas, esta es la que deja más aire al centro más
// apretado (2,3). Pasa las pruebas duras, así que es la que queda (paso 4).
// Hasta la etapa caminos-y-esquina la esquina era una recta: con un solo codo
// para J, K, O, P y V, el campo de la O y la P entre la muralla y el camino
// quedaba con un paso de 2,8 con cualquiera de estas ocho (pide 4). Con el
// codo abierto de la O y la P (más abajo), ese campo tiene sitio y la curva
// vuelve. Su precio, anotado en la bitácora: el granjero de ese campo, a 0°,
// pisa 9 u² de muralla (el 3,5 % de su figura).
const NW_CURVE = "C90 20 20 90 0 100"; // desde (100, 0)
/** La muralla de cada ciudad de esquina, de una esquina de la loseta a la otra. */
export const CORNER_WALL = { NW: `M100 0${NW_CURVE}`, NE: mapPath(`M100 0${NW_CURVE}`, ([x, y]) => [100 - x, y]) } as const;

// Las dos ciudades de la I son dos veces la ciudad de un lado: la del norte es
// la tapa de la E (capWall, la misma curva que la D, la H, la J, la K y la L)
// y la del oeste es su espejo por la diagonal, (x, y) → (y, x), que es la
// misma tapa girada al lado oeste. En el juego son la misma clase de ciudad
// que la de la E y la H, una ciudad de un solo lado, así que no llevan una
// curva aparte.
//
//      (0,0) ──────────────────────────── (100,0)
//        │╲ ▒▒▒▒▒▒▒▒ ciudad del norte ▒▒▒▒╱
//        │▒╲    ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾          la tapa de la E
//        │▒ ╲·  ← la cuña de pasto entre los rellenos llega hasta la esquina
//        │▒  │
//        │▒  │  pasto
//        │▒ ╱   ciudad del oeste: la misma tapa, espejada
//      (0,100)
//
// Se tocan SOLO en la esquina (0, 0). La tapa sale de la esquina con pendiente
// 45 / 50 = 0,9, menos que la de la diagonal (1): la del norte queda siempre
// por encima de la diagonal y la del oeste, su espejo, siempre a la izquierda.
// Ningún punto queda dentro de las dos, y entre ellas el pasto entra en cuña
// por la diagonal (lo mide tiles.test.ts).
//
// Eso vale para los RELLENOS de las ciudades. Lo pintado es otra cosa: cada
// muralla tiene 5,6 de franja a cada lado de su curva (almenas arriba, cara
// abajo), y cerca de la esquina las curvas están más cerca que eso. Sobre la
// diagonal las dos murallas se montan, y encima va la torre del encuentro
// (TWIN_MEET, en (16,5; 16,5)): en el levantamiento de tools/survey.ts la
// diagonal es muralla hasta cerca de (12; 12), después torre, y pasto recién
// desde (20,75; 20,75) o (21,25; 21,25) según el giro (la grilla es de media
// unidad). El pasto que se ve no llega a la esquina: se ve desde ahí. tiles.test.ts fija ese tope; si se
// acepta o no lo decide quien dirige con la lámina a la vista.
//
// Hasta esta etapa la I tenía otra forma, y se cuenta entera. Dos bandas de
// unos 20 de hondo que salían juntas de la esquina por un muro común, derecho,
// hasta (20, 20), y de ahí cada una seguía con su cuadrática (controles en
// (90, 30) y (30, 90)). El punto (20, 20) lo eligió la etapa murallas-y-caminos
// para la torre que entonces iba ahí; desde «ubicación» esa torre ya no iba
// ahí y el punto se quedó sin razón. En el cierre del 2026-12-29 quien dirige
// le escribió una regla (las murallas se separan en la esquina de la grilla
// donde se juntan las dos ciudades y el campo), después de saber el valor y
// sin probar otros puntos. Esa regla duró un cierre: se retira porque los tres
// revisores del panel de la lámina, que miraron solo nuestro dibujo, leyeron la
// I como UNA ciudad en forma de L con un muro adentro, y a 32 px la franja del
// oeste casi desaparecía. La regla de hoy la escribió quien dirige antes de
// implementarla, mirando a ojo una maqueta hecha a mano sobre nuestro propio
// dibujo; no se probaron más formas (bitácora, «ultima: la I y la plaza»).
//
// La grilla sigue diciendo que la celda de la esquina, (10, 10), es de la
// ciudad del norte. Con dos tapas ese centro cae en la cuña de pasto, igual
// que los centros (10, 10) y (90, 10) de la E quedan fuera de su tapa.
/** La muralla de cada ciudad de la I, desde la esquina que comparten: la tapa de la E y su espejo por la diagonal. */
export const TWIN_WALL = { N: capWall(), W: mapPath(capWall(), ([x, y]) => [y, x]) } as const;

export const CITY_PATH = (c: City): string =>
  c.kind === "cap"
    ? capPath(c.side, c.depth)
    : c.kind === "twin"
      ? // La muralla y, para cerrar, el borde de la loseta de su lado
        `${TWIN_WALL[c.side]}Z`
      : c.kind === "corner"
        ? c.sides === "NW"
          ? `M0 0 H100 ${NW_CURVE}Z`
          : `${CORNER_WALL.NE}V0Z`
        : c.kind === "band"
          ? // La muralla norte y, de vuelta por abajo, la sur recorrida de este a oeste
            `${NORTH_WALL}V100Q50 ${100 - 2 * BAND_DEPTH} 0 100Z`
          : c.kind === "three"
            ? `M0 0 H100 V100 Q50 ${SOUTH} 0 100Z`
            : "M0 0 H100 V100 H0Z";

/** Donde el camino de la S y la T entra a la ciudad: sobre la muralla, al medio. */
export const GATE: readonly [x: number, y: number] = [50, SOUTH_FIELD_TOP];

// Los caminos tienen dos orígenes, y se dice cuál es cuál:
//
//   regla propia (0.4)   el recto (D, U), el codo abierto (O, P) y el ramal
//                        derecho de la abadía y la puerta (A, S, T)
//   trazo de 0.3         la curva de la V, la de la J y la de la K, y los
//                        brazos de los cruces: L, W y X
//
// Los de 0.3 vienen de 0.2 (0.3 los conservó sin tocarlos). 0.2 los ajustó
// midiendo el arte del juego original. El dibujo 0.4 los había rehecho por
// regla propia dos veces: en las curvas, primero un codo cerrado y después
// un cuarto de círculo (J, K, V); en los cruces, un ramal
// derecho y después un ramal con vaivén (la S del recto a escala 0,3). Al
// verlos junto a las losetas del juego original, el dueño del proyecto dijo
// que «el camino parece una serpiente» y que la primera versión era lo más
// cercano, y el 2026-12-29 pidió reponer los trazos de 0.3 tal cual, con la
// maqueta a la vista y sabiendo que este documento iba a decir de dónde
// salen. Se copiaron número por número desde `git show
// tiles-v0.3.0:packages/tiles/src/tiles.ts`, con los mismos espacios: no se
// redondearon, no se llevaron a la retícula ni se mezclaron con la regla de
// 0.4. Por eso no están en la retícula de 10 (R1 del brief) y tiles.test.ts
// los trae como excepción escrita, con su cuenta
// (docs/bitacora-0.4.md, «caminos del 0.3»).
//
// Una regla vale para todos: todo camino cruza el borde de la loseta en
// ángulo recto, así empalma sin quiebre con el de la vecina (§11 del brief;
// lo exige tiles.test.ts). Los trazos de 0.3 ya la cumplían. El ancho no
// cambia (ROAD en fixtures.ts).
//
//   recto   (regla propia) de un lado al de enfrente: una S de dos cúbicas.
//           La primera sale derecha del borde (su primer control, (20, 50),
//           va sobre el eje) y llega al centro (50, 50); la segunda es la
//           primera girada 180° alrededor del centro, así que en el centro
//           las dos tangentes son la misma y no hay quiebre. Los controles
//           van en la retícula de 10.
//
//           Se rehízo a pedido del dueño del dibujo, que la quería «más
//           sinuosa» (etapa «a pedido del dueño», docs/bitacora-0.4.md). El
//           recto anterior que el dueño prefería (el de 0.2 y 0.3) se había
//           dibujado midiendo el arte oficial del juego; de él se tomó solo el
//           carácter descrito con palabras, ningún número (ni de 0.2 ni de
//           0.3). La lista de candidatos se ordena así: primero el vaivén (lo más que se
//           aparta del eje) más cercano a un paso de retícula, 10; a igual
//           vaivén, la de menor curvatura máxima; después el sentido, con el
//           mismo orden fijo de antes (primero la que se aparta hacia el sur).
//           El vaivén vale 4/9 del corrimiento d de los controles de adentro:
//           con d = 20 es 8,9, el más cercano a 10. La primera de esa lista
//           pasa las pruebas duras. (Hasta esa etapa la lista ponía primero la
//           más suave, y quedaba d = 10: 4,4 de vaivén.)
//
//                                          ╭─── (70,30) ───╮        y < 50
//             (0,50) ═══╮              (50,50)                ╰═══ (100,50)
//                       ╰─── (30,70) ───╯                             y > 50
//                       se aparta 8,9 del eje, a cada lado
//
//           El precio, aceptado por quien dirige: los centros de las celdas de
//           camino (30, 50) y (70, 50) de la D, y sus giros en la U, quedan a
//           8,6 del eje y se dibujan como pasto (drawn.test.ts los lista).
//
//   codo abierto (O, P)   (regla propia) de un lado al vecino, perpendicular
//           a los dos y simétrico por la diagonal: controles en (90, 50) y
//           (50, 90). La grilla pone camino en (70, 70) y ciudad en el
//           centro. Pasa por (71,25; 71,25). De todo centro de celda de campo
//           a más de 5,1 del eje, el que deja más centros de camino debajo.
//
//               ╔═══ (100,50)
//             ╔═╝    pasa por (71,25; 71,25)
//             ║
//             ║ (50,100)
//
//           El dibujo 0.1, el primero de este paquete, ya traía dos codos (ES
//           y ESt) para estas losetas; sus números no estaban en la retícula y
//           no se copiaron. El codo cerrado de 0.4 (el de J, K y V, que fue
//           a = 40 y después un cuarto de círculo con a = 70) dejó de usarse
//           cuando volvió la curva de 0.3: su historia está en
//           docs/bitacora-0.4.md («caminos-y-esquina», «a pedido del dueño»).
//
//   curva de la V, de la J y de la K   (trazo de 0.3) del lado al vecino. No
//           es un cuarto de círculo: se pasa hacia un lado y vuelve. La de la
//           V (WS) y la de la J (ES) son dos trazos distintos, no espejo uno
//           del otro, y la K tiene la suya (WSc), que dobla más arriba y más
//           cerrada que la de la J. Así las traía 0.3.
//
//              V (WS), del oeste al sur         J (ES), del este al sur
//              (0,50) ══╮                            ╭══ (100,50)
//                       ╰═╮  sube hasta y 39,9,      ╭═╯  pasa por (48, 57)
//                         ║  se abre hasta x 65,1 ╔═╝    y se abre hasta x 39,6
//                       ╔═╝                       ╚╗
//                       ║ (50,100)                 ║ (50,100)
//
//           (extremos medidos sobre la curva, no son puntos de control)
//
//   brazos de la W y la X   (trazo de 0.3) del medio de cada lado al centro,
//           con una ondulación suave. toN es toS girado media vuelta, y toE
//           es toW girado media vuelta: dos brazos, no cuatro.
//
//   brazos de la L   (trazo de 0.3) los tres caminos de la L se juntan más
//           abajo, en (50, 55): el cruce va ahí (`hub`), no en el centro, y
//           el caserío se arma alrededor de ese punto.
//
//               ▒▒▒▒▒▒▒▒ ciudad ▒▒▒▒▒▒▒▒
//                ╲__________________╱
//                     pasto (F5)
//            (0,50) ══╮          ╭══ (100,50)
//                     ╰══╗  ╔═══╯
//                        (50,55)  ← el cruce
//                          ║
//                          ║ (50,100)
//
//   ramal derecho (A, S, T)   (regla propia) del borde al centro, derecho. No
//           ondulan el de la abadía (ABBEY: llega a una puerta que no gira)
//           ni el de la puerta de la ciudad (pasa por un arco y es el mismo
//           derecho, recortado donde está la puerta). El ramal con vaivén de
//           los cruces que existió en 0.4 (la S del recto a escala 0,3,
//           pegada al borde) dejó de usarse cuando volvieron los brazos de
//           0.3; su historia, con las tres listas que se probaron, está en
//           docs/bitacora-0.4.md, «etapa extra: ramales».
const STRAIGHT = "M0 50C20 50 30 70 50 50C70 30 80 50 100 50";
/** El codo abierto (O, P): la grilla le pone camino a la celda (70, 70). */
const BEND_OPEN = "M100 50C90 50 50 90 50 100";
/** El camino de la abadía: derecho hasta el centro, por su propia razón (la puerta de la iglesia no gira). */
const ABBEY = "M50 100V50";

/** Los caminos del dibujo, con nombre. fields.ts parte el pasto por estas mismas curvas. */
export const ROADS = {
  WE: STRAIGHT,
  NS: turnPath(STRAIGHT, 90),
  // Trazo de 0.3 (viene de 0.2, que lo ajustó midiendo el arte del juego
  // original), repuesto tal cual por decisión del dueño (2026-12-29). La V.
  WS: "M0 50 C16 50 30 39 44 40 C60 41 66 54 65 66 C64 78 50 84 50 100",
  // Trazo de 0.3, mismo origen y misma decisión. La J.
  ES: "M100 50 C88 50 82 47 74 51 C66 55 56 54 48 57 C40 60 37 68 42 76 C46 83 50 88 50 100",
  // Trazo de 0.3, mismo origen y misma decisión. La K: en 0.3 tenía su propia
  // curva, distinta de la de la J y de la de la V.
  WSc: "M0 50 C10 50 17 48.5 26 48 C36 47.5 46 51 51 59 C54 65 54.5 71 53.5 76 C52.5 82 50 90 50 100",
  ESt: BEND_OPEN,
  // Los brazos de la W y la X: trazos de 0.3, mismo origen y misma decisión.
  toS: "M50 100 C50 90 55 84 53 74 C52 66 50 60 50 50",
  toE: "M100 50 C88 50 82 47 72 48 C64 49 58 50 50 50",
  toW: "M0 50 C12 50 18 53 28 52 C36 51 42 50 50 50",
  toN: "M50 0 C50 10 45 16 47 26 C48 34 50 40 50 50",
  // Los brazos de la L, que se juntan en (50, 55): trazos de 0.3, mismo origen
  // y misma decisión.
  lowE: "M100 50 C88 50 82 47 72 49 C64 51 58 55 50 55",
  lowS: "M50 100 C50 91 44 86 45 77 C46 70 50 63 50 55",
  lowW: "M0 50 C12 50 18 53 28 53 C36 53 42 55 50 55",
  // La abadía: el ramal derecho, entero. Va derecho del borde hasta el centro
  // porque la iglesia no gira con la loseta: así el camino le llega de frente
  // por los cuatro lados.
  //
  //      giro 0          giro 90          giro 180         giro 270
  //        ⛪                                ║
  //        ║           ══⛪               ⛪               ⛪══
  //        ║
  abbey: ABBEY,
  gate: `M50 100V${SOUTH_FIELD_TOP}`,
};
const R = ROADS;

// Las 24 como se anotan a mano. hasShield y hasCity no se escriben aquí:
// salen de estos mismos datos al armar BASE_TILES, así nunca se contradicen.
const ANNOTATED: Omit<BaseTile, "hasShield" | "hasCity">[] = [
  { id: "A", count: 2, edges: ["campo", "campo", "camino", "campo"], monastery: true, roads: [R.abbey] },
  { id: "B", count: 4, edges: ["campo", "campo", "campo", "campo"], monastery: true },
  { id: "C", count: 1, edges: ["ciudad", "ciudad", "ciudad", "ciudad"], cities: [{ kind: "full" }], shield: true },
  { id: "D", count: 4, edges: ["ciudad", "camino", "campo", "camino"], cities: [{ kind: "cap", side: "N" }], roads: [R.WE] },
  { id: "E", count: 5, edges: ["ciudad", "campo", "campo", "campo"], cities: [{ kind: "cap", side: "N" }] },
  { id: "F", count: 2, edges: ["campo", "ciudad", "campo", "ciudad"], cities: [{ kind: "band" }], shield: true },
  { id: "G", count: 1, edges: ["campo", "ciudad", "campo", "ciudad"], cities: [{ kind: "band" }] },
  { id: "H", count: 3, edges: ["ciudad", "campo", "ciudad", "campo"], cities: [{ kind: "cap", side: "N" }, { kind: "cap", side: "S" }] },
  { id: "I", count: 2, edges: ["ciudad", "campo", "campo", "ciudad"], cities: [{ kind: "twin", side: "N" }, { kind: "twin", side: "W" }] },
  { id: "J", count: 3, edges: ["ciudad", "camino", "camino", "campo"], cities: [{ kind: "cap", side: "N" }], roads: [R.ES] },
  { id: "K", count: 3, edges: ["ciudad", "campo", "camino", "camino"], cities: [{ kind: "cap", side: "N" }], roads: [R.WSc] },
  { id: "L", count: 3, edges: ["ciudad", "camino", "camino", "camino"], cities: [{ kind: "cap", side: "N" }], roads: [R.lowE, R.lowS, R.lowW], junction: true, hub: [50, 55] },
  { id: "M", count: 2, edges: ["ciudad", "ciudad", "campo", "campo"], cities: [{ kind: "corner", sides: "NE" }], shield: true },
  { id: "N", count: 3, edges: ["ciudad", "ciudad", "campo", "campo"], cities: [{ kind: "corner", sides: "NE" }] },
  { id: "O", count: 2, edges: ["ciudad", "camino", "camino", "ciudad"], cities: [{ kind: "corner", sides: "NW" }], shield: true, roads: [R.ESt] },
  { id: "P", count: 3, edges: ["ciudad", "camino", "camino", "ciudad"], cities: [{ kind: "corner", sides: "NW" }], roads: [R.ESt] },
  { id: "Q", count: 1, edges: ["ciudad", "ciudad", "campo", "ciudad"], cities: [{ kind: "three" }], shield: true },
  { id: "R", count: 3, edges: ["ciudad", "ciudad", "campo", "ciudad"], cities: [{ kind: "three" }] },
  { id: "S", count: 2, edges: ["ciudad", "ciudad", "camino", "ciudad"], cities: [{ kind: "three" }], shield: true, roads: [R.gate] },
  { id: "T", count: 1, edges: ["ciudad", "ciudad", "camino", "ciudad"], cities: [{ kind: "three" }], roads: [R.gate] },
  { id: "U", count: 8, edges: ["camino", "campo", "camino", "campo"], roads: [R.NS] },
  { id: "V", count: 9, edges: ["campo", "campo", "camino", "camino"], roads: [R.WS] },
  { id: "W", count: 4, edges: ["campo", "camino", "camino", "camino"], roads: [R.toE, R.toS, R.toW], junction: true },
  { id: "X", count: 1, edges: ["camino", "camino", "camino", "camino"], roads: [R.toN, R.toE, R.toS, R.toW], junction: true },
];

/**
 * Las 24 losetas, en el orden de siempre (A–X). Cada objeto se arma una sola
 * vez: TileArt y las cachés usan la loseta como clave, así que hay que pasar
 * estos mismos objetos, no copias.
 */
export const BASE_TILES: BaseTile[] = ANNOTATED.map((t) => ({ ...t, hasShield: Boolean(t.shield), hasCity: Boolean(t.cities?.length) }));

/** Los lados después de girar la loseta en sentido horario. */
export function rotateEdges(e: BaseTile["edges"], turn: Turn): BaseTile["edges"] {
  const k = toTurn(turn) / 90;
  return [0, 1, 2, 3].map((i) => e[(i - k + 4) % 4]) as BaseTile["edges"];
}

/** Tipo de Carcassonne Lab (1–24) → nuestra letra. */
export const LAB_LETTER = "TSNMPOGFIHEKJLDUVWXBACRQ";

// Elementos de cada tipo de Lab, sin girar: 5 filas de norte a sur, 5 celdas
// de oeste a este, cada una con su clase (C, R, F, M, X) y su número.
export const LAB_LAYOUT = [
  "C2C2C2C2C2/C2C2C2C2C2/C2C2C2C2C2/C2C2R1C2C2/C2F3R1F4C2",
  "C2C2C2C2C2/C2C2C2C2C2/C2C2C2C2C2/C2C2R1C2C2/C2F3R1F4C2",
  "C1C1C1C1C1/C1C1C1C1F2/C1C1C1F2F2/C1C1F2F2F2/C1F2F2F2F2",
  "C1C1C1C1C1/C1C1C1C1F2/C1C1C1F2F2/C1C1F2F2F2/C1F2F2F2F2",
  "C2C2C2C2C2/C2C2C2C2F3/C2C2C2F3R1/C2C2F3R1F4/C2F3R1F4F4",
  "C2C2C2C2C2/C2C2C2C2F3/C2C2C2F3R1/C2C2F3R1F4/C2F3R1F4F4",
  "C1F2F2F2C1/C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1F3F3F3C1",
  "C1F2F2F2C1/C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1F3F3F3C1",
  "C1C1C1C1C1/C2F3F3F3F3/C2F3F3F3F3/C2F3F3F3F3/C2F3F3F3F3",
  "C1C1C1C1C1/F3F3F3F3F3/F3F3F3F3F3/F3F3F3F3F3/C2C2C2C2C2",
  "C1C1C1C1C1/F2F2F2F2F2/F2F2F2F2F2/F2F2F2F2F2/F2F2F2F2F2",
  "C2C2C2C2C2/F3F3F3F3F3/R1R1R1F3F3/F4F4R1F3F3/F4F4R1F3F3",
  "C2C2C2C2C2/F3F3F3F3F3/F3F3R1R1R1/F3F3R1F4F4/F3F3R1F4F4",
  "C4C4C4C4C4/F5F5F5F5F5/R1R1X0R2R2/F6F6R3F7F7/F6F6R3F7F7",
  "C2C2C2C2C2/F3F3F3F3F3/R1R1R1R1R1/F4F4F4F4F4/F4F4F4F4F4",
  "F3F3R1F4F4/F3F3R1F4F4/F3F3R1F4F4/F3F3R1F4F4/F3F3R1F4F4",
  "F2F2F2F2F2/F2F2F2F2F2/R1R1R1F2F2/F3F3R1F2F2/F3F3R1F2F2",
  "F4F4F4F4F4/F4F4F4F4F4/R1R1X0R2R2/F5F5R3F6F6/F5F5R3F6F6",
  "F5F5R4F6F6/F5F5R4F6F6/R1R1X0R2R2/F8F8R3F7F7/F8F8R3F7F7",
  "F2F2F2F2F2/F2F2F2F2F2/F2F2M1F2F2/F2F2F2F2F2/F2F2F2F2F2",
  "F3F3F3F3F3/F3F3F3F3F3/F3F3M1F3F3/F3F3R2F3F3/F3F3R2F3F3",
  "C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1",
  "C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1C1F2C1C1/C1F2F2F2C1",
  "C1C1C1C1C1/C1C1C1C1C1/C1C1C1C1C1/C1C1F2C1C1/C1F2F2F2C1",
];

/**
 * La loseta de esa letra. Con una letra que no existe lanza un TilesError
 * "unknown-tile" (antes devolvía `undefined` con un tipo que prometía una
 * loseta, y el error saltaba más lejos, sin nombrar la letra). Si la letra
 * viene de afuera, pregunta antes con `isTileId`.
 */
export function tileById(id: TileId): BaseTile {
  const tile = BASE_TILES.find((t) => t.id === id);
  if (!tile) throw noTile(id);
  return tile;
}

/**
 * ¿Es una letra de loseta? Solo un texto de un carácter entre "A" y "X".
 *
 * No mira LAB_LETTER (nuestra letra para cada tipo de Carcassonne Lab): que la grilla de Lab
 * cambie no tiene por qué cambiar qué letras existen. Comparar texto compara
 * códigos de carácter, así que "Á", "a" o "Y" quedan afuera, y un emoji no
 * pasa porque ocupa dos.
 */
export const isTileId = (v: unknown): v is TileId => typeof v === "string" && v.length === 1 && v >= "A" && v <= "X";

const KIND = { C: "ciudad", R: "camino", F: "campo" } as const;
// Ojo con indexOf: "" y "TS" también "están" en el texto de las letras. Por eso se pregunta primero si es una letra.
const labType = (id: TileId) => (isTileId(id) ? LAB_LETTER.indexOf(id) + 1 : 0);

/**
 * El error de pedir una loseta que no existe. Antes cada función fallaba a su
 * manera (o, peor, respondía con la grilla de la T: "" y "TS" "están" dentro
 * del texto de las letras).
 */
export const noTile = (id: unknown) => new TilesError("unknown-tile", `Unknown tile "${typeof id === "string" ? id : typeof id}": tiles go from A to X.`);

// Lados del tipo de Lab, leídos del centro de cada borde de su grilla
function labEdges(type: number): BaseTile["edges"] {
  const g = LAB_LAYOUT[type - 1].split("/").map((r) => r.match(/../g)!);
  const at = (r: number, c: number) => KIND[g[r][c][0] as keyof typeof KIND] ?? "campo";
  return [at(0, 2), at(2, 4), at(4, 2), at(2, 0)];
}

// Cuánto hay que girar nuestro dibujo para que quede como el tipo de Lab sin girar
const OFFSET = new Map<TileId, Turn>(
  BASE_TILES.map((t) => {
    const want = labEdges(labType(t.id));
    const off = TURNS.find((k) => rotateEdges(t.edges, k).every((e, i) => e === want[i]));
    if (off === undefined) throw new Error(`la loseta ${t.id} no calza con su tipo de Lab`);
    return [t.id, off];
  }),
);

/**
 * Nuestra loseta (letra y giro) para un tipo de Lab girado `rotation` cuartos
 * de vuelta, o null si ese tipo no existe (los hay del 1 al 24). Un giro que
 * no se entiende cuenta como sin girar: nunca lanza por eso.
 */
export function fromLab(type: number, rotation: number): { id: TileId; turn: Turn } | null {
  const id = Number.isInteger(type) ? LAB_LETTER[type - 1] : undefined;
  if (!isTileId(id)) return null;
  return { id, turn: toTurn(OFFSET.get(id)! + quartersToDegrees(rotation)) };
}

/**
 * La grilla 5×5 de elementos de una loseta ya girada, como la ve el tablero.
 * Con una letra que no existe falla con un mensaje claro: devolver la grilla
 * de otra loseta sería peor.
 */
export function layoutOf(id: TileId, turn: Turn): string[][] {
  const type = labType(id);
  if (!type) throw noTile(id);
  let g: string[][] = LAB_LAYOUT[type - 1].split("/").map((r) => [...r.match(/../g)!]);
  const quarters = ((toTurn(turn) - OFFSET.get(id)! + 360) % 360) / 90;
  for (let k = 0; k < quarters; k++) g = g.map((_, r) => g.map((row) => row[r]).reverse()); // cuarto de vuelta horario
  return g;
}

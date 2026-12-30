// Lo que puebla cada loseta (v3): casas, torres, la torre del homenaje, la
// puerta, el caserío del cruce, pinos, arbustos, matas y manchas de pasto.
//
// La geometría (ciudades, caminos, curvas de las murallas, monasterios) sigue
// siendo la de tiles.ts; ahí la loseta solo marca si lleva escudo. Aquí solo
// hay adornos. Cada uno se ubica en la loseta sin girar. Al girarla, el adorno
// cambia de lugar pero se dibuja siempre derecho, como el monasterio.
//
// Hay dos clases de adorno:
//
//   los fijos        torres, puerta, escudo, torre del homenaje, caserío,
//                    granja, pinos y arbustos: salen de reglas en
//                    fixtures.ts (lo construido desde la etapa «ubicación»
//                    del dibujo 0.4 y el paisaje desde la etapa «paisaje»).
//                    Antes iban en tablas que 0.2 llenó mirando la caja
//   los repartidos   las casas de cada ciudad y el suelo (manchas, matas,
//                    piedritas): los reparte tools/survey.ts con reglas y quedan
//                    guardados en baked.ts
//
// Las casas vienen en dos repartos, según de qué tamaño se vea la loseta:
//
//   el pueblo (housesOf)       la ciudad habitada: casas de tres tamaños que
//                              pueden montarse (la de adelante tapa medio
//                              muro de la de atrás, nunca su techo). El motivo
//                              lo trajo 0.2 mirando el arte oficial; desde el
//                              dibujo 0.4 se reparte por regla (cuota por
//                              área, tools/survey.ts). Se anota en la loseta
//                              sin girar y gira con ella
//   la aldea (fewHousesOf)     pocas casas, más grandes, y ninguna cerca del
//                              caballero: para cuando la loseta se ve chica.
//                              Va anotada giro por giro
//
// Aquí solo se leen: dibujar una loseta no calcula nada.
import { GROUNDS, TOWNS, VILLAGES } from "./baked";
import { turnPoint, type Point } from "./fixtures";
import { houseFoot } from "./shapes";
import type { BaseTile, Turn } from "./tiles";

export {
  bushesOf, bushHalf, CHURCH, farmOf, gateOf, gateTowersOf, hamletOf, hasGate, HOUSE_HALF, hubOf, keepOf, PINE_HALF, pinesOf, PLAZA, towersOf, turnPoint, turnProp, wallsOf,
  type Point, type Prop, type Wall,
} from "./fixtures";

/** Una casa: centro, tamaño y hacia dónde mira (1 o -1). */
export type House = readonly [x: number, y: number, scale: number, facing: number];

/** Una mancha: centro, radios e inclinación. */
export type Patch = readonly [at: Point, rx: number, ry: number, tilt: number];

export type Ground = {
  /** Manchas oscuras y claras del pasto, y de tierra en la ciudad. Giran con la loseta. */
  dark: readonly Patch[];
  light: readonly Patch[];
  dirt: readonly Patch[];
  /** Matas del pasto: cambian de lugar al girar, pero se dibujan derechas. */
  tufts: readonly Point[];
  /** Piedritas de la ciudad. */
  specks: readonly Point[];
};

/**
 * Las casas de la loseta girada, de atrás hacia adelante: por el pie de su
 * caja (la de pie más arriba primero) y, al mismo pie, de izquierda a derecha.
 * En ese orden se pintan (townLayers de shapes.ts): la de adelante tapa a la de
 * atrás, como en un dibujo a mano.
 */
export function housesOf(tile: BaseTile, turn: Turn): House[] {
  return (TOWNS[tile.id] ?? []).map(([x, y, scale, facing]) => [...turnPoint([x, y], turn), scale, facing] as const).sort((a, b) => houseFoot(a) - houseFoot(b) || a[0] - b[0]);
}

/** Las casas de la loseta girada cuando se ve chica (la aldea), en el orden en que se dibujan. */
export const fewHousesOf = (tile: BaseTile, turn: Turn): readonly House[] => VILLAGES[tile.id]?.[turn / 90] ?? [];

/** El suelo de la loseta sin girar. */
export const groundOf = (tile: BaseTile): Ground => GROUNDS[tile.id];

/** Las matas de la loseta girada. */
export const tuftsOf = (tile: BaseTile, turn: Turn): Point[] => groundOf(tile).tufts.map((point) => turnPoint(point, turn));

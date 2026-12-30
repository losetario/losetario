// Escribe baked.ts: la tabla con todo lo que survey.ts mide sobre el dibujo.
//
// No se corre a mano como programa: lo usa baked.test.ts, que compara la tabla
// guardada con la que saldría hoy. Si cambiaste una loseta y la tabla quedó
// vieja, esa prueba falla; `pnpm bake` (en packages/tiles) la rehace.
import { landscapeFromFields, placeLandscape } from "../src/fixtures";
import type { Patch } from "../src/scenery";
import { anchorsOf, landOf, townOf, villageOf } from "./survey";
import { BASE_TILES, TURNS } from "../src/tiles";

const list = (values: readonly number[]) => `[${values.join(",")}]`;
const patches = (items: readonly Patch[]) => `[${items.map(([at, rx, ry, tilt]) => `[${list(at)},${rx},${ry},${tilt}]`).join(",")}]`;
const points = (items: readonly (readonly number[])[]) => `[${items.map(list).join(",")}]`;
// Las etiquetas van en orden alfabético simple (por código de letra): igual en cualquier máquina, tenga el idioma que tenga.
const spots = (items: ReadonlyMap<string, { cx: number; cy: number; r: number }>) =>
  `{${[...items]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1)) // nunca son iguales: son las claves de un Map
    .map(([label, { cx, cy, r }]) => `${label}:${list([cx, cy, r])}`)
    .join(",")}}`;

/** El texto completo de baked.ts, tal como debe quedar con el dibujo de hoy. */
export function bakedSource(): string {
  const towns: string[] = [];
  const villages: string[] = [];
  const grounds: string[] = [];
  const anchors: string[] = [];
  const landscapes: string[] = [];
  for (const tile of BASE_TILES) {
    const town = townOf(tile);
    if (town.length) towns.push(`  ${tile.id}: ${points(town)},`);
    // Toda loseta con ciudad lleva sus cuatro giros, aunque en alguno (o en todos) la aldea no tenga casas.
    if (tile.cities) villages.push(`  ${tile.id}: [${TURNS.map((turn) => points(villageOf(tile, turn))).join(",")}],`);
    const land = landOf(tile);
    grounds.push(`  ${tile.id}: {dark:${patches(land.dark)},light:${patches(land.light)},dirt:${patches(land.dirt)},tufts:${points(land.tufts)},specks:${points(land.specks)}},`);
    anchors.push(`  ${tile.id}: [${anchorsOf(tile).map(spots).join(",")}],`);
    // El paisaje sale de la regla misma (placeLandscape), nunca de farmOf y compañía, que leen esta tabla
    const { farm, pines, bushes } = landscapeFromFields(placeLandscape(tile));
    landscapes.push(`  ${tile.id}: {farm:${farm ? list(farm) : "null"},pines:${points(pines)},bushes:${points(bushes)}},`);
  }
  return `// GENERADO: no lo edites a mano. Lo escribe bake.ts con lo que mide survey.ts.
// Si cambiaste una loseta: pnpm bake (en packages/tiles)
//
// Lo que cuesta calcular y no cambia nunca mientras no cambie el dibujo:
// dónde va cada casa (las del pueblo y las de la aldea), dónde hay manchas y
// matas, dónde van la granja, los pinos y los arbustos, y dónde se apoya cada
// meeple. Dibujar una loseta solo lee estas tablas.
import type { Landscape } from "./fixtures";
import type { Ground, House } from "./scenery";
import type { TileId } from "./tiles";

/** Un punto de apoyo: [x, y, holgura]. */
type Spot = readonly [cx: number, cy: number, r: number];

/** Las casas de cada ciudad, en la loseta sin girar: [x, y, tamaño, hacia dónde mira]. */
export const TOWNS: Readonly<Partial<Record<TileId, readonly House[]>>> = {
${towns.join("\n")}
};

/**
 * La aldea: las pocas casas que lleva cada ciudad cuando la loseta se ve chica
 * (detalle "micro"). Una lista por giro (0, 90, 180 y 270), ya en la loseta
 * girada y en el orden en que se dibujan.
 */
export const VILLAGES: Readonly<Partial<Record<TileId, readonly (readonly House[])[]>>> = {
${villages.join("\n")}
};

/** El suelo de cada loseta sin girar. Mancha: [[x, y], radio x, radio y, inclinación]. */
export const GROUNDS: Readonly<Record<TileId, Ground>> = {
${grounds.join("\n")}
};

/**
 * El paisaje de cada loseta sin girar: la granja (o null), los pinos y los
 * arbustos, cada uno [x, y, tamaño]. Sale de la regla R5 (placeLandscape en
 * fixtures.ts); farmOf, pinesOf y bushesOf lo leen y lo giran.
 */
export const LANDSCAPES: Readonly<Record<TileId, Landscape>> = {
${landscapes.join("\n")}
};

/** Dónde se apoya cada meeple: un punto por elemento en cada giro (0, 90, 180 y 270), ya en la loseta girada. */
export const SPOTS: Readonly<Record<TileId, readonly Readonly<Record<string, Spot>>[]>> = {
${anchors.join("\n")}
};
`;
}

// Los colores de las losetas. TileArt no trae ninguno escrito: usa estas
// variables CSS, así cada sitio decide cuándo es de noche (cada uno lo marca a
// su manera) y puede ajustar un tono sin tocar el dibujo.
//
// De dónde sale cada tono (0.4). La versión 0.2 midió los tonos sobre las
// losetas de la caja del juego y cambió siete (ciudad, piedra, muralla,
// camino, borde de camino, muro de casa y teja), además de agregar pizarra,
// tierra, paja, pasto hondo y claro, y sombra. El pasto no lo tocó porque ya
// calzaba con esa medición; en 0.4 es base nuestra y queda igual a 0.1. 0.4
// rehace los demás desde los tonos de 0.1, los de los libros, por una regla:
//
//   tono de 0.1 ──▶ se mueve solo su claridad (HSL), de a 1 punto, ──▶ el primer
//                   hasta cumplir los criterios de contraste            paso que
//                                                                       cumple queda
//
// Los criterios son los pares vecinos del brief (§5), con un solo umbral de
// 1,3 de día y de noche (el brief pedía 1,5 de día; ver abajo), y la tinta con
// el umbral de abajo. Si un tono cumple aclarándolo y también oscureciéndolo,
// se arma la paleta entera con cada sentido y gana: 1.º la que deja más tonos
// de 0.1 sin tocar; a igualdad, 2.º la que deja menos tonos rehechos a menos de
// 2 puntos de claridad del blanco o del negro (se cuentan: una con uno le gana
// a una con dos); a igualdad, 3.º la que suma menos puntos movidos; y si todo
// empata, el sentido que acerca primero al criterio que falla (tools/color.ts).
// La tinta pide contraste 3 contra lo que contornea (el de WCAG para objetos
// gráficos), no 4,5, que es el de texto. La tinta en 3 y los tres criterios
// de los dos sentidos los decidió quien dirige al ver la lámina de la primera
// cuenta, que dejaba la paleta lavada; el desempate final lo agregó la etapa
// color-2 y que el 2.º se cuente lo dejó así su código. El umbral único de 1,3
// entre áreas lo decidió quien dirige después de comparar el dibujo con las
// losetas originales (etapa ajustes-color): con 1,5 de día la ciudad bajaba 27
// puntos, a un ocre oscuro. Ningún tono sale de esa comparación: cambió el
// umbral y la cuenta se volvió a correr entera.
//
// Ningún tono de 0.2 se usó de partida. La cuenta entera vive en
// tools/color.ts y palette.test.ts exige que estos valores sean lo que sale de
// ahí; la tabla tono por tono está en docs/bitacora-0.4.md (sección «color») y
// la del umbral único en docs/bitacora-0.4.md, sección «ajustes de la comparación: color».

import { TilesError } from "./errors";

export const DAY = {
  // Base nuestra: los de 0.1, tal cual.
  "--tg-grass": "#93b74d",
  // Derivados del pasto: claridad −4 y +4 (el paso de derivado).
  "--tg-grass-deep": "#88ab45",
  "--tg-grass-lit": "#9cbd5c",
  "--tg-tuft": "#4b7a2d",
  "--tg-leaf": "#6f9f3c",
  // La ciudad de 0.1, sin mover: con el umbral único de 1,3 ya se separa del
  // pasto (1,32). Con 1,5 de día bajaba 27 puntos, a #ae812f.
  "--tg-city": "#dfc088",
  // Tierra: la ciudad, claridad −4.
  "--tg-city-deep": "#dbb778",
  // La piedra de 0.1, sin mover: ya cumple contra la tinta.
  "--tg-stone": "#f7eed8",
  // La muralla de 0.1, sin mover: la tinta se lee sobre ella también a la
  // sombra (3,79; pide 3).
  "--tg-wall": "#b59a6c",
  // Pizarra: el azul del escudo aclarado 24 puntos, lo mínimo para que el
  // contorno de tinta se lea sobre el cono, también a la sombra (3).
  "--tg-slate": "#598ce1",
  "--tg-shield": "#1d4fa3",
  // Paja: el oro de 0.1 (que 0.2 sacó de la paleta), sin mover: ya cumple.
  "--tg-straw": "#f7d987",
  // El camino de 0.1, sin mover: ya se separa de la ciudad (1,497; pide 1,3) y del pasto
  // (1,98). Su borde, el de 0.1, tampoco se mueve.
  "--tg-road": "#f8edd0",
  "--tg-road-edge": "#7a5c32",
  "--tg-edge": "#4a3519",
  // Sombra: la tinta, translúcida, con el menor alfa (de a 0,05) que oscurece
  // el muro de casa al menos 4 puntos de claridad.
  "--tg-shade": "rgba(74, 53, 25, 0.1)",
  "--tg-frame": "rgba(58, 44, 20, 0.7)",
  "--tg-depth": "rgba(40, 28, 10, 0.45)",
  // El muro de casa de 0.1, sin mover: ya se separa de la ciudad (1,33).
  "--tg-building": "#f1dfb8",
  // La teja de 0.1 (#c9572f) se aclara 8 puntos: lo mínimo para que su
  // contorno de tinta se lea, también a la sombra (3). Sin sombra bastaban 4.
  "--tg-roof": "#d56f4c",
} as const;

export type TileColor = keyof typeof DAY;

/**
 * Los mismos tonos de noche.
 *
 * - Base nuestra, y los rehechos que de día no se movieron (la ciudad entre
 *   ellos): su noche de 0.1.
 * - Los que de día se movieron (solo la teja): el día nuevo con 11 puntos
 *   menos de claridad, contados sobre la claridad sin redondear. 11 es la
 *   mediana de cuánto bajaba cada tono de día a noche en 0.1.
 * - Los derivados: su misma fórmula sobre la base de noche. La pizarra queda
 *   apenas más clara que la de día porque el escudo de noche de 0.1 es más claro
 *   que el de día.
 *
 * Todos cumplen con eso los contrastes de noche sin moverse más.
 */
export const NIGHT: Readonly<Record<TileColor, string>> = {
  "--tg-grass": "#6c8a3a",
  "--tg-grass-deep": "#617c34",
  "--tg-grass-lit": "#779840",
  "--tg-tuft": "#365a20",
  "--tg-leaf": "#52782d",
  "--tg-city": "#b89a66",
  "--tg-city-deep": "#b29158",
  "--tg-stone": "#d8ccae",
  "--tg-wall": "#937d57",
  "--tg-slate": "#6292db",
  "--tg-shield": "#24559f",
  "--tg-straw": "#e0c06a",
  "--tg-road": "#e0d4b2",
  "--tg-road-edge": "#4d3a1d",
  "--tg-edge": "#21180b",
  "--tg-shade": "rgba(33, 24, 11, 0.1)",
  "--tg-frame": "rgba(14, 10, 4, 0.8)",
  "--tg-depth": "rgba(0, 0, 0, 0.55)",
  "--tg-building": "#cbb88e",
  "--tg-roof": "#bd522c",
};

/** Escribe los colores dentro del SVG, para donde no hay hoja de estilos: un <img>, un correo, una lámina. */
export function inlineColors(svg: string, colors: Readonly<Record<TileColor, string>> = DAY): string {
  return svg.replace(/var\((--[a-z-]+)\)/g, (_, name: string) => {
    const color = colors[name as TileColor];
    // Un color que falta en la tabla es un error de uso, con su código (errors.ts)
    if (!color) throw new TilesError("missing-color", `Missing color ${name}.`);
    return color;
  });
}

/** Las variables como texto CSS, para pegarlas en la regla de cada tema. */
export const cssVariables = (colors: Readonly<Record<TileColor, string>>): string =>
  Object.entries(colors)
    .map(([name, color]) => `${name}: ${color};`)
    .join("\n");

// Lo fijo de una loseta ya girada, como trazos SVG listos para pintar: caminos,
// ciudad, murallas, torres, puerta, torre del homenaje, iglesia, caserío,
// granja, árboles y escudo. Todo lo que no depende de las tablas de baked.ts.
//
// Lo leen dos:
//
//   TileArt           le agrega las casas y el suelo (que sí salen de baked.ts)
//                     y junta todo por color
//   tools/survey.ts   pinta estos mismos trazos en una grilla para medir dónde
//                     cabe cada casa y cada meeple
//
//   tiles.ts + fixtures.ts ──▶ layers.ts ──┬──▶ TileArt         (dibujar)
//                                           └──▶ tools/survey.ts (medir)
//
// Así lo que se mide es, trazo por trazo, lo que se dibuja: no hay una copia
// de los tamaños en cada lado.
import { bushesOf, farmOf, gateOf, gateTowersOf, hamletOf, keepOf, pinesOf, PLAZA, shieldOf, towersOf, WALL, wallsOf } from "./fixtures";
import { flatten, inside, shiftPath, turnPath, type Pt } from "./paths";
import { bushes, gatehouse, houses, keeps, pines, roundedSquare, shield, towers, type Tower } from "./shapes";
import { CITY_PATH, type BaseTile, type Turn } from "./tiles";

// La iglesia de tres cuartos: el campanario atrás, la nave con su techo largo
// y el frente con la puerta. No gira ni cambia de lugar. El motivo entró en
// 0.2 mirando el arte oficial del juego (brief, §2 y §9); en 0.4 se conserva
// el motivo y sus medidas salen del módulo de la casa (fixtures.ts, «El
// módulo»: un paso H = 1,875 a lo ancho y V = 1,4 a lo alto).
//
// Se rehízo a pedido del dueño del dibujo, que vio la lámina y pidió una
// iglesia parecida a la anterior en carácter, con medidas propias: torre
// alta, nave compacta y la puerta al frente, donde llega el camino de la A.
// Esa iglesia anterior que el dueño prefería (la de 0.2 y 0.3) se había
// dibujado midiendo el arte oficial del juego. De ella se tomó solo el
// carácter que el dueño describió con palabras, no números: ningún número de
// la iglesia de 0.2 ni de la de 0.3 se usó. Cada medida sale de una regla
// escrita antes en la bitácora (docs/bitacora-0.4.md, «a pedido del dueño»).
//
//                ┼  17,8    la cruz: palo de 4V, brazo de 2H a V de arriba
//                ▲  23,4    techo del campanario: equilátero sobre su alero (14)
//               ╱ ╲
//              ╱   ╲
//             ╱_____╲ 37,4  alero del campanario (4H de medio ancho)
//              │ ∩ │        el campanario asoma 7V sobre el caballete (la
//              │   │        tabla decía 8V; ver abajo); cuerpo de 3H de medio
//              │   │ ─────────── ▲  47,2  ancho, eje en el extremo de atrás del caballete (x = 29,4)
//             ╱│   │          ╱ ╲       hastial: equilátero sobre el frente (14)
//            ╱ │   │         ╱ ○ ╲      techo de la nave: del alero al caballete,
//           ╱__│___│________╱_____╲ 61,2  corrido medio frente
//           │  ∩      ∩    │  ███  │    una ventana cada media casa de la nave
//           │______________│__███__│ 72,4  la puerta, sobre el eje del camino
//         21,9            42,5  50  57,5
//           ├── nave: 11H ─┼frente┤
//                            1 casa
//
//   de abajo hacia arriba   pared 8V (11,2) + hastial 14 + campanario 8V
//                           (11,2) + techo 14 = 50,4. Centrada en y = 50 iba
//                           de 24,8 a 75,2; con eso el ladrón de la A a 0°
//                           tapaba 3,8 u² de la iglesia. La primera salida de
//                           la regla (correrla de a un paso V) la subió 2
//                           pasos: el pie queda en 72,4. Ahí el arbusto
//                           (87, 30) de la A y la B, girado 270°, tapaba 2 u²
//                           de la cruz y el techo del campanario; la segunda
//                           salida (acortar lo que asoma el campanario de a un
//                           paso V, con el pie quieto) lo dejó en 7V (9,8):
//                           el edificio va de 23,4 a 72,4. Ese arbusto era
//                           de la tabla de entonces y ya no existe: desde la
//                           etapa de paisaje los árboles salen por regla, y
//                           hoy ni la A ni la B tienen uno en (87, 30). El
//                           campanario se quedó en 7V igual, como se decidió
//                           en «junta-paisaje» (no se reabrió)
//   de izquierda a derecha  el frente mide 8H (15) y su centro cae en x = 50,
//                           sobre el ramal de la A (M50 100 V50), así que el
//                           camino llega a la puerta; la nave y el campanario
//                           quedan a la izquierda. La nave se escribió de 12H
//                           (casa y media); con 12H y la iglesia subida, el
//                           ladrón de la A a 90° rozaba su punta de atrás
//                           (0,5 u²), y con la iglesia más abajo volvía a fallar
//                           el de 0°: ningún paso V ni acortar el campanario
//                           sirvió para los dos. Se bajó la nave un paso H, a
//                           11H (20,625), el primero con que pasan las pruebas
//                           duras (paso 4 de R2 llevado a una medida, §11 del
//                           brief). Es una tercera salida que el encargo no
//                           nombraba; quien dirige la aceptó (adenda del
//                           2026-12-29 al §11 del brief, punto 9)
//
//   Por la puerta sobre el camino y las salidas, la iglesia ya no está centrada
//   en la celda del monasterio como pide R6 del brief: la caja del edificio va
//   de x 21,9 a 57,5 e y 23,4 a 72,4 (centro en 39,7; 47,9). La excepción
//   está escrita en la bitácora.
//
// Todo va en décimos. Las medidas de la tabla que caen en centésimas (20,625,
// 5,625, 1,875…) se escriben al décimo más cercano, simétricas a su eje (en un
// empate, hacia afuera): se corren a lo más 0,05. El terreno pisado sobresale
// 1,9 por lado en vez de 1,875 (de 20 a 59,4).
//
// La caja del edificio (piedra, pared y techos, sin la cruz ni el terreno)
// va de (21,9; 23,4) a (57,5; 72,4). CHURCH (fixtures.ts) sale de estos trazos,
// y una prueba (tile-art.test.ts) lo exige.
export const CHURCH_ART = {
  /** El terreno pisado al pie del edificio: sobresale un paso H por lado y mide media casa de alto. */
  ground: "M20 72.4a19.7 5.6 0 1 0 39.4 0a19.7 5.6 0 1 0-39.4 0",
  /** El cuerpo del campanario (escondido abajo por el techo) y el frente con su hastial. */
  stone: "M23.8 61.2V37.4H35V61.2ZM42.5 72.4V61.2L50 47.2L57.5 61.2V72.4Z",
  /** La pared de la nave. */
  building: "M21.9 72.4V61.2H42.5V72.4Z",
  /** El techo del campanario y el de la nave. */
  roofs: "M21.9 37.4L29.4 23.4L36.9 37.4ZM50 47.2H29.4L21.9 61.2H42.5Z",
  /** La mitad derecha del techo del campanario y la pared de la nave, a la sombra. */
  shade: "M29.4 23.4L36.9 37.4H29.4ZM21.9 61.2H42.5V72.4H21.9Z",
  /** La ventana del campanario, la puerta, las dos ventanas de la nave y el rosetón. */
  ink:
    "M28.5 45.8v-1.4a.9 .9 0 0 1 1.8 0v1.4Z" +
    "M47.2 72.4v-5.6a2.8 2.8 0 0 1 5.6 0v5.6Z" +
    "M28.5 66.8v-2.8a.9 .9 0 0 1 1.8 0v2.8ZM36 66.8v-2.8a.9 .9 0 0 1 1.8 0v2.8Z" +
    "M49.1 59.8a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0-1.8 0",
  /** La cruz. */
  lines: "M29.4 17.8V23.4M27.5 19.2H31.3",
} as const;

// El camino de la abadía se dibuja hasta donde su eje entra a la iglesia.
//
// El camino gira con la loseta y la iglesia no: se dibuja siempre derecha. El
// ramal llega hasta el centro (ROADS.abbey, tiles.ts), y con la iglesia de
// antes daba lo mismo, porque su cuerpo tapaba el centro entero. La de la
// etapa «a pedido del dueño» es alta y en L: en el centro queda la punta del
// hastial, que es más angosta que el camino, y el final del camino asomaba al
// lado. Lo vio quien dirige en la lámina de esa etapa.
//
//      antes del arreglo            ahora
//          /\                        /\
//         /  \▒ ← asomaba           /  \
//        /    \▒                   /    \
//       ┌──────┐                  ┌──────┐
//       │  ∩   │                  │  ∩   │
//       └──║───┘                  └──║───┘
//          ║                         ║   ← termina en el umbral de la puerta
//
// La regla: desde el borde, el camino avanza por su eje y se corta en el
// primer punto que cae dentro del edificio (piedra, pared o techo). Así llega
// a la puerta desde el sur, al campanario desde el oeste, a la cumbrera desde
// el norte y al hastial desde el este. Lo que cambia es solo lo que se dibuja:
// el camino del juego (el que usan los campos y las anclas) sigue llegando al
// centro.
const CHURCH_SOLID: readonly Pt[][] = [CHURCH_ART.stone, CHURCH_ART.building, CHURCH_ART.roofs]
  .flatMap((d) => d.split(/(?=M)/))
  .map((d) => flatten(d));
const ABBEY_ROADS = new Map<string, string>();

/** El camino de la abadía tal como se dibuja en la loseta girada: del borde a donde su eje entra a la iglesia. */
export function abbeyRoadOf(road: string, turn: Turn): string {
  const key = `${turn}|${road}`;
  const known = ABBEY_ROADS.get(key);
  if (known) return known;
  const line = flatten(turnPath(road, turn));
  const [from, to] = [line[0], line[line.length - 1]];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  // De a un décimo, que es el paso en que están escritos los trazos
  const tenths = Math.round(length * 10);
  let end = to;
  for (let i = 0; i <= tenths; i++) {
    const at: Pt = [from[0] + ((to[0] - from[0]) * i) / tenths, from[1] + ((to[1] - from[1]) * i) / tenths];
    if (CHURCH_SOLID.some((poly) => inside(at, poly))) {
      end = [Math.round(at[0] * 10) / 10, Math.round(at[1] * 10) / 10];
      break;
    }
  }
  const drawn = `M${from[0]} ${from[1]}L${end[0]} ${end[1]}`;
  ABBEY_ROADS.set(key, drawn);
  return drawn;
}

type Homes = { walls: string; roofs: string; shade: string };

export type FixedLayers = {
  /** Los caminos y el suelo de la ciudad, girados con la loseta. "" si no hay. */
  roads: string;
  city: string;
  /** La muralla: el adarve, la cara de piedra (más abajo) y las almenas (más arriba). */
  walls: { walk: string; face: string; crest: string } | null;
  /** Las torres de la muralla. */
  posts: Tower;
  keep: (Tower & { bands: string }) | null;
  /** La puerta, con sus dos torres. */
  door: (Tower & { arch: string }) | null;
  church: typeof CHURCH_ART | null;
  /** El caserío del cruce: sus casas y la plaza (sin pozo desde la etapa «ajustes de la comparación»; cuadrada y de camino desde «ultima»). */
  hamlet: (Homes & { plaza: string }) | null;
  farm: Homes | null;
  trees: { trees: string; light: string };
  plants: { crowns: string; leaves: string };
  shield: { outline: string; quarters: string } | null;
};

/** Lo fijo de la loseta girada. Es puro: mismos datos, mismos trazos. */
export function fixedLayers(t: BaseTile, turn: Turn): FixedLayers {
  const lines = wallsOf(t);
  const walk = lines.length ? turnPath(lines.map((wall) => wall.path).join(""), turn) : "";
  const gate = gateOf(t, turn);
  const keepAt = keepOf(t, turn);
  const farmAt = farmOf(t, turn);
  const shieldAt = shieldOf(t, turn);
  // El caserío va donde se juntan los caminos (gira con la loseta), con las casas siempre derechas.
  const village = hamletOf(t, turn);
  return {
    // En la abadía el camino se corta donde entra a la iglesia (abbeyRoadOf, arriba)
    roads: t.roads ? (t.monastery ? t.roads.map((road) => abbeyRoadOf(road, turn)).join("") : turnPath(t.roads.join(""), turn)) : "",
    city: t.cities ? turnPath(t.cities.map(CITY_PATH).join(""), turn) : "",
    walls: walk ? { walk, face: shiftPath(walk, 0, WALL.face), crest: shiftPath(walk, 0, WALL.crest) } : null,
    posts: towers(towersOf(t, turn)),
    keep: keepAt && keeps([keepAt]),
    door: gate && gatehouse(gate, turn, gateTowersOf(t, turn)),
    church: t.monastery ? CHURCH_ART : null,
    hamlet: village && {
      ...houses(village.houses),
      // El contorno va por el medio del borde: con él, lo pintado es lo que mide plazaGap
      plaza: roundedSquare(village.at[0], village.at[1], PLAZA.half, PLAZA.corner),
    },
    farm: farmAt && houses([farmAt]),
    trees: pines(pinesOf(t, turn)),
    plants: bushes(bushesOf(t, turn)),
    // Sin <g translate>: quien lee el SVG de la API ubica las losetas por sus translate.
    shield: shieldAt && shield(shieldAt),
  };
}

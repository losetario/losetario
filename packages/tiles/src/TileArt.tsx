// Una loseta del juego base dibujada por nosotros con código (nunca imágenes del juego),
// en 100×100 unidades. El trazo es el del libro: tinta café, colores
// planos, edificios siempre derechos. Los colores salen de las variables
// --tg-* (palette.ts), así funciona en claro y oscuro.
//
// De dónde sale la composición. Los motivos de las torres con cono azul y de
// la iglesia de tres cuartos entraron en 0.2 (el «dibujo v3») mirando el arte
// oficial del juego; en 0.4 se conservan los motivos y sus medidas salen del
// módulo de la casa (fixtures.ts, «El módulo»). Las murallas salen de la
// regla R3 del brief, y los caminos de la D, la U, la O, la P, la A, la S y la
// T, de la R4. Los de la L, la W, la X, la V, la J y la K, no: son los trazos
// de 0.3 (que vienen de 0.2, ajustados midiendo el arte del juego original),
// repuestos tal cual el 2026-12-29 por decisión del dueño (tiles.ts). Desde
// la etapa de ubicación (R5) las torres, el escudo, la torre del homenaje y
// el caserío del cruce se ubican por regla, y desde la etapa «paisaje» también
// granjas, pinos y arbustos (lo que da la regla se hornea en baked.ts; la
// granja, desde «junta-paisaje», solo en las losetas de puro camino). La iglesia, el codo cerrado, el recto y
// el caserío se rehicieron otra vez a pedido del dueño del dibujo, con reglas
// propias (etapa «a pedido del dueño»). Después de que quien dirige comparó
// el dibujo con las losetas del juego original, el caserío volvió a cambiar
// por regla propia (plaza más chica, sin pozo; desde la etapa «ultima»,
// cuadrada y de camino, a pedido del panel de revisión de la lámina, que solo
// miró nuestro dibujo) y se probó ondular el ramal:
// las dos primeras listas pisaban las casas y el ramal quedó derecho; con la
// tercera ondula solo en la parte de afuera, la S del recto a escala 0,3
// (etapas «ajustes de la comparación» y «ramales con el vaivén afuera»; quien
// las implementó no vio esas imágenes). Ese ramal y el codo cerrado en cuarto
// de círculo dejaron de usarse cuando volvieron los trazos de 0.3 (etapa
// «caminos del 0.3»). Lo dicho entero, en docs/brief-dibujo-0.4.md,
// docs/bitacora-0.4.md (el ramal, en «etapa extra: ramales»),
// docs/bitacora-0.4.md, «caminos del 0.3» y PROVENANCE.md.
//
// Todo lo de un mismo color va en un solo trazo, salvo el pueblo montado (más
// abajo), y las capas van en este orden:
//
//   pasto → manchas → campo de alguien → suelo de la iglesia → matas
//     → camino, ciudad, tierra y plaza
//     → muralla (cara, almenas, adarve)
//     → lo construido, de atrás hacia adelante:
//         piedra de la iglesia → madera clara → tejas → paja → sombra
//         → el pueblo montado, capa por capa (muro, teja, sombra)
//         → piedra de torres y puerta → bandas de la torre del homenaje
//         → pizarra → sombra de las torres → tinta (puertas, ventanas) → cruz
//     → pinos y arbustos → escudo
//
// La excepción a «un solo trazo por color» es el pueblo cuando unas casas
// tapan el muro de otras (townLayers de shapes.ts): una casa va en la capa
// 1 + la mayor de las casas de atrás que tapa, cada capa lleva su muro, su
// teja y su sombra en trazos propios y va antes que la siguiente, para que la
// de adelante quede encima. Las que no tapan a ninguna (la capa 0) siguen en
// los trazos de madera clara, tejas y sombra de arriba.
//
// El dibujo sale ya girado: los trazos que giran con la loseta (camino,
// ciudad, muralla, manchas) se giran punto por punto, y los edificios se
// quedan derechos. Adentro de la loseta no hay ningún `transform`: pesa
// menos y quien lee el SVG no tiene que deshacer nada.
//
// Dibujar no calcula nada caro. Lo fijo sale de layers.ts (los mismos trazos
// que tools/survey.ts midió), y dónde va cada casa (las del pueblo y las de la
// aldea), cada mancha y cada mata ya viene medido en baked.ts. Lo poco que se arma (girar trazos, juntar casas en un
// solo trazo, o en unas pocas capas si unas tapan el muro de otras) se hace una vez por (loseta, giro, detalle) y queda guardado:
// los renders siguientes solo leen ese dibujo y le agregan lo que cambia de
// una loseta a otra en la misma página (el uid y los campos pintados).
//
//   render ──► tileDrawing(t, turn, detail) ──► ¿guardado? ── sí ──► se usa
//                                                   │
//                                                   no ──► drawingOf() una vez
import { Fragment } from "react";
import { INK, inkAttr, PLAZA, ROAD, SHIELD, WALL } from "./fixtures";
import { fixedLayers } from "./layers";
import { fewHousesOf, groundOf, housesOf, tuftsOf, turnPoint, type Patch } from "./scenery";
import { BUSH_WIDTH, houses, LEAF_WIDTH, oval, specks, townLayers, tufts } from "./shapes";
import { toTurn, type BaseTile, type Turn } from "./tiles";
import { tileUid, tintPathOf, usableTints } from "./tints";

/** Un campo pintado. `play` marca el de la jugada, para quien lee el SVG como texto. */
export type FieldTint = { label: string; fill: string; play?: boolean };

/**
 * Cuánto detalle lleva el dibujo.
 *
 *   full    la loseta completa: para verla grande (una jugada, una ficha, una página impresa)
 *   mini    la misma loseta sin lo que a tamaño de tablero no se alcanza a ver:
 *           manchas, matas, piedritas, almenas, el punteado del adarve, las
 *           saeteras de las torres, sombras y brillos
 *   micro   la mini con la ciudad simplificada, para cuando la loseta se ve de
 *           lejos: en vez del pueblo entero, una aldea de pocas casas más
 *           grandes que deja un claro donde se para el caballero (o ninguna
 *           casa, donde no caben dos)
 *
 * `full` y `mini` tienen la misma composición (mismas casas, torres y árboles,
 * en el mismo lugar): una mesa en `mini` se lee igual, con un tercio menos de
 * nodos. `micro` solo cambia las casas de las ciudades; todo lo demás, y el
 * sitio de cada meeple, es igual en los tres.
 */
export type TileDetail = "full" | "mini" | "micro";

/**
 * Qué casas lleva la ciudad.
 *
 *   town      el pueblo: la ciudad llena de casas
 *   village   la aldea: pocas casas más grandes, y un claro donde se para el
 *             caballero (o ninguna casa, donde no caben dos)
 *
 * El detalle ya elige una de las dos (la aldea en `micro`, el pueblo en `full`
 * y en `mini`). Esto sirve para pedirlas por separado: lo fino del dibujo va
 * por un lado y las casas por otro.
 *
 *                      town                 village
 *   detail="full"      full                 la aldea con el detalle fino
 *   detail="mini"      mini                 igual a micro
 *   detail="micro"     igual a mini         micro
 *
 * La casilla de arriba a la derecha es la única que el detalle solo no da:
 * una mesa grande impresa, donde la loseta mide poco pero el papel aguanta el
 * trazo fino, o un tablero ampliado donde igual se quiere ver al caballero.
 */
export type TileHouses = "town" | "village";

type TileArtProps = {
  t: BaseTile;
  turn?: Turn;
  /**
   * Lo que distingue los id de esta loseta (sus clipPath) de los de las demás.
   * Debe ser único en la página: dos losetas con el mismo uid comparten ids y
   * una termina recortada con la forma de la otra. Puede traer cualquier
   * carácter: lo que no sea letra, número o guion se escribe como su código
   * (tileUid: "mesa 7" queda "mesa_20_7"), igual en los id que en los url(#…).
   */
  uid: string;
  /**
   * Campos que se pintan, con su relleno. Un campo que la loseta no tiene se
   * ignora, y si un campo viene dos veces, vale el primero.
   */
  tints?: readonly FieldTint[];
  /** Cuánto detalle lleva (ver TileDetail). Sin él, el dibujo completo: en un tablero, pásale detailFor(px). */
  detail?: TileDetail;
  /** Qué casas lleva la ciudad (ver TileHouses). Sin él, las que dice el detalle: la aldea en micro, el pueblo en los otros dos. */
  houses?: TileHouses;
};

/** Sin tints: siempre la misma lista vacía, para no armar una nueva en cada render. */
const NO_TINTS: readonly FieldTint[] = [];

/**
 * Cuánto detalle conviene para una loseta que se va a ver de `px` píxeles de lado.
 *
 * Bajo 72 px el detalle fino (matas, manchas, piedritas, almenas, el punteado
 * del adarve, saeteras, sombras y brillos) mide un píxel o menos: no se
 * alcanza a ver y solo pesa (la loseta completa trae la mitad más de nodos que
 * la mini). Desde 72 px ya se nota y va la loseta completa.
 *
 * Bajo 56 px les pasa lo mismo a las casas: a 36 px cada una mide 3 o 4 px,
 * el pueblo se vuelve un tejido de techos y el caballero se pierde en él. Ahí
 * va la aldea (micro).
 *
 *   36 px (mesa en el teléfono) → micro     56 px → mini     72 px → full
 *
 * `px` es el tamaño con que la loseta se VE. Si el tablero se dibuja a un
 * tamaño y después se achica con CSS, pasa el tamaño final.
 */
export const MINI_BELOW_PX = 72;
export const MICRO_BELOW_PX = 56;
export const detailFor = (px: number): TileDetail => (px < MICRO_BELOW_PX ? "micro" : px < MINI_BELOW_PX ? "mini" : "full");

/** La tinta de lo construido: mientras mida 1 no se escribe (ver inkAttr). */
const BUILDING_INK = inkAttr(INK.building);

/**
 * Los guiones de la muralla, a lo largo de su curva. Todo sale de WALL
 * (fixtures.ts): una almena y un hueco del mismo ancho (`merlon`, 2 pasos H),
 * así que el dibujo se repite cada 4 pasos (7,5). La junta del adarve va bajo
 * el medio de cada hueco.
 *
 *      0   1,75     3,75        7,5
 *      ├────┤                    ├──   la piedra de la almena (sin su tinta)
 *    ├────────┤               ├─────   la tinta de la almena: 1 más por lado
 *                 ├──┤             la junta del adarve, centrada en el hueco
 *               (3,69 a 5,56)
 */
const CREST = {
  inkDash: `${WALL.merlon} ${WALL.merlon}`,
  stoneDash: `${WALL.merlon - 2 * WALL.ink} ${WALL.merlon + 2 * WALL.ink}`,
  jointDash: `${WALL.joint} ${2 * WALL.merlon - WALL.joint}`,
  // Donde empieza la junta: el hueco arranca al terminar la tinta de la almena (3,75 − 1) y la junta va a su medio
  jointOffset: -(WALL.merlon - WALL.ink + (WALL.merlon - WALL.joint) / 2),
} as const;

/** Las manchas, giradas con la loseta. Un óvalo dado media vuelta es el mismo óvalo: la inclinación queda entre −90 y 90. */
const ovals = (list: readonly Patch[], turn: Turn) =>
  list
    .map(([at, rx, ry, tilt]) => {
      const lean = (tilt + turn) % 180;
      return oval(turnPoint(at, turn), rx, ry, lean > 90 ? lean - 180 : lean);
    })
    .join("");

/**
 * Todo lo que el dibujo de una loseta calcula y que depende solo de
 * (loseta, giro, fino o no, pueblo o aldea): los trazos ya girados de cada
 * capa. Ni el uid ni los tints entran aquí, así que se puede guardar y reusar.
 *
 * Los valores se guardan tal cual los arma el cálculo (un texto, "", false o
 * null): el JSX de abajo los lee así.
 */
function drawingOf(t: BaseTile, turn: Turn, fine: boolean, village: boolean) {
  const { roads, city, walls, posts, keep, door, church, hamlet, farm, trees, plants, shield } = fixedLayers(t, turn);
  // La aldea ya viene girada; el pueblo se gira aquí. El pueblo va en capas de
  // profundidad (townLayers): la capa 0 va en los trazos de siempre, junto con
  // la iglesia, la granja y el caserío; cada capa más es un trío de trazos
  // propio, pintado después, porque esas casas tapan el muro de otra.
  const [homes, ...over] = village ? [houses(fewHousesOf(t, turn))] : townLayers(housesOf(t, turn));
  const ground = fine && groundOf(t);
  const grassDark = ground && ovals(ground.dark, turn);
  const grassLight = ground && ovals(ground.light, turn);
  const dirt = ground && ovals(ground.dirt, turn);
  const stones = ground && specks(ground.specks.map((point) => turnPoint(point, turn)));
  const grassTufts = fine && tufts(tuftsOf(t, turn));

  // Un trazo por color. El orden de las capas hace el resto.
  const stone = posts.bodies + (keep?.bodies ?? "") + (door?.bodies ?? "");
  const building = (church?.building ?? "") + homes.walls + (farm?.walls ?? "") + (hamlet?.walls ?? "");
  const roofs = (church?.roofs ?? "") + homes.roofs + (hamlet?.roofs ?? "");
  const slate = posts.cones + (keep?.cones ?? "") + (door?.cones ?? "");
  const shade = fine && (church?.shade ?? "") + homes.shade + (farm?.shade ?? "") + (hamlet?.shade ?? "");
  const towerShade = fine && posts.shade + (keep?.shade ?? "") + (door?.shade ?? "");
  const ink = (church?.ink ?? "") + (door?.arch ?? "");
  // La cruz de la iglesia se dibuja siempre; las saeteras de las torres, solo en grande.
  const lines = (church?.lines ?? "") + (fine ? posts.slits + (keep?.slits ?? "") + (door?.slits ?? "") : "");
  // Las capas del pueblo que tapan a otras, en orden; la sombra, solo en grande
  const mounted = over.map((layer) => ({ walls: layer.walls, roofs: layer.roofs, shade: fine && layer.shade }));
  return {
    mounted,
    fine, grassDark, grassLight, dirt, stones, grassTufts, roads, city, church, farm, keep, stone, building, roofs, slate, shade, towerShade, ink, lines, trees, plants,
    wallPath: walls?.walk ?? "",
    wallFace: walls?.face ?? "",
    wallCrest: fine && (walls?.crest ?? ""),
    plaza: hamlet?.plaza ?? "",
    shield: shield?.outline ?? "",
    quarters: shield?.quarters ?? "",
  };
}

type Drawing = ReturnType<typeof drawingOf>;

/**
 * Los dibujos ya calculados, por loseta y luego por "giro, fino o no, casas".
 *
 *   WeakMap  loseta (el objeto) ──►  Map  "90 fine town"      ──►  Drawing   (full)
 *                                         "90 plain town"     ──►  Drawing   (mini)
 *                                         "90 plain village"  ──►  Drawing   (micro)
 *                                         "90 fine village"   ──►  Drawing   (full con aldea)
 *                                         …                   (hasta 16 por loseta)
 *
 * La clave no lleva el nombre del detalle sino lo que el detalle decide: así
 * `mini` con aldea y `micro` son el mismo dibujo guardado, no dos iguales.
 *
 * La clave es el objeto y no la letra: una loseta armada a mano con la misma
 * letra tiene su propio dibujo. Y al ser WeakMap, si esa loseta se suelta, su
 * dibujo se va con ella. Ojo: una loseta no se debe cambiar después de
 * dibujarla (se trata como inmutable); si la cambias, arma un objeto nuevo.
 */
const DRAWINGS = new WeakMap<BaseTile, Map<string, Drawing>>();

/**
 * El dibujo de (loseta, giro, detalle, casas), calculado una sola vez.
 *
 * El giro, el detalle y las casas se limpian ANTES de armar la clave. Si no,
 * un giro que llega como texto ("90") o pasado de vuelta (450) dejaría
 * guardado un dibujo a medio girar, y lo vería todo el que pida después el
 * giro 90 de verdad.
 *
 * Unas casas que no existen ("aldea", null, 3) son como no decir nada: valen
 * las del detalle.
 */
export function tileDrawing(t: BaseTile, anyTurn: Turn, anyDetail: TileDetail, anyHouses?: TileHouses): Drawing {
  const turn = toTurn(anyTurn);
  const detail: TileDetail = anyDetail === "mini" || anyDetail === "micro" ? anyDetail : "full";
  /** El detalle fino: lo que ni `mini` ni `micro` dibujan. */
  const fine = detail === "full";
  const village = anyHouses === "village" || (anyHouses !== "town" && detail === "micro");
  let byKey = DRAWINGS.get(t);
  if (!byKey) {
    byKey = new Map();
    DRAWINGS.set(t, byKey);
  }
  const key = `${turn} ${fine ? "fine" : "plain"} ${village ? "village" : "town"}`;
  let drawing = byKey.get(key);
  if (!drawing) {
    drawing = drawingOf(t, turn, fine, village);
    byKey.set(key, drawing);
  }
  return drawing;
}

/** La loseta dibujada en 100×100 unidades, para meterla en cualquier SVG (el tablero). */
export function TileArt({ t, turn: anyTurn = 0, uid, tints = NO_TINTS, detail = "full", houses: homes }: TileArtProps) {
  // Un giro raro (-90, 450, "90") se lleva a su giro válido: el dibujo y los campos pintados usan el mismo.
  const turn = toTurn(anyTurn);
  // Solo esto depende del uid y de los tints; todo lo demás viene guardado.
  const clip = `bt-${tileUid(uid)}`;
  const { mounted, fine, wallPath, wallFace, wallCrest, grassDark, grassLight, dirt, stones, grassTufts, roads, city, church, plaza, farm, keep, stone, building, roofs, slate, shade, towerShade, ink, lines, trees, plants, shield, quarters } =
    tileDrawing(t, turn, detail, homes);
  const painted = usableTints(t, tints);
  return (
    <g>
      <clipPath id={clip}>
        <rect width="100" height="100" rx="4" />
      </clipPath>
      {/* canto del cartón: no gira */}
      <rect x="3" y="4" width="100" height="100" rx="4" fill="var(--tg-depth)" />
      {/* Lo común a casi todo va aquí arriba una sola vez: sin relleno y con las uniones redondas. */}
      <g clipPath={`url(#${clip})`} fill="none" strokeLinejoin="round">
        <rect width="100" height="100" fill="var(--tg-grass)" />
        {grassDark && <path d={grassDark} fill="var(--tg-grass-deep)" />}
        {grassLight && <path d={grassLight} fill="var(--tg-grass-lit)" />}
        {/* El campo de alguien: el relleno no gira, para que las rayas de un empate calcen entre losetas. */}
        {/* Un consumidor que lee el SVG como texto reconoce este rect tal cual, con x, y y en este orden: no lo acortes. */}
        {/* Un tint de un campo que la loseta no tiene, o repetido, no se dibuja (tints.ts). */}
        {painted.map(({ label, fill, play }) => {
          const field = tintPathOf(t, turn, label);
          return (
            field && (
              <g key={label}>
                <clipPath id={`${clip}-${label}`}>
                  <path d={field} />
                </clipPath>
                <rect x="0" y="0" width="100" height="100" fill={fill} clipPath={`url(#${clip}-${label})`} data-play={play ? "1" : undefined} />
              </g>
            )
          );
        })}
        {church && <path d={church.ground} fill="var(--tg-grass-deep)" />}
        {grassTufts && <path d={grassTufts} stroke="var(--tg-tuft)" strokeWidth=".9" strokeLinecap="round" />}
        {roads && <path d={roads} stroke="var(--tg-road-edge)" strokeWidth={ROAD.edge} />}
        {roads && <path d={roads} stroke="var(--tg-road)" strokeWidth={ROAD.fill} />}
        {city && <path d={city} fill="var(--tg-city)" />}
        {dirt && <path d={dirt} fill="var(--tg-city-deep)" />}
        {stones && <path d={stones} stroke="var(--tg-city-deep)" strokeWidth="1.5" strokeLinecap="round" />}
        {/* La plaza del cruce: cuadrada y de camino (camino ensanchado, no ciudad), pintada después de los caminos. */}
        {/* Su borde cruza cada camino y lo corta: cada camino termina en su lado de la plaza. Sin pozo. */}
        {plaza && <path d={plaza} fill="var(--tg-road)" stroke="var(--tg-road-edge)" strokeWidth={PLAZA.edge} />}
        {/* La muralla, de atrás hacia adelante: la cara de piedra, las almenas y el adarve (el camino de ronda). */}
        {wallPath && (
          <>
            <path d={wallFace} stroke="var(--tg-edge)" strokeWidth={WALL.faceWidth} />
            <path d={wallFace} stroke="var(--tg-wall)" strokeWidth={WALL.faceWidth - 2 * WALL.ink} />
            {wallCrest && (
              <>
                <path d={wallCrest} stroke="var(--tg-edge)" strokeWidth={WALL.crestWidth} strokeDasharray={CREST.inkDash} strokeDashoffset={WALL.ink} />
                <path d={wallCrest} stroke="var(--tg-stone)" strokeWidth={WALL.crestWidth - 2 * WALL.ink} strokeDasharray={CREST.stoneDash} />
              </>
            )}
            <path d={wallPath} stroke="var(--tg-edge)" strokeWidth={WALL.walk} />
            <path d={wallPath} stroke="var(--tg-stone)" strokeWidth={WALL.walk - 2 * WALL.ink} />
            {fine && <path d={wallPath} stroke="var(--tg-wall)" strokeWidth={WALL.walk - 2 * WALL.ink} strokeDasharray={CREST.jointDash} strokeDashoffset={CREST.jointOffset} />}
          </>
        )}
        {(stone || building || church) && (
          <g stroke="var(--tg-edge)" strokeWidth={BUILDING_INK}>
            {church && <path d={church.stone} fill="var(--tg-stone)" />}
            {building && <path d={building} fill="var(--tg-building)" />}
            {roofs && <path d={roofs} fill="var(--tg-roof)" />}
            {farm && <path d={farm.roofs} fill="var(--tg-straw)" />}
            {shade && <path d={shade} fill="var(--tg-shade)" stroke="none" />}
            {/*
              El pueblo, de atrás hacia adelante: cada capa tapa el muro de alguna casa de una capa
              anterior (nunca su techo). Muro, techo y sombra de una capa van antes de la siguiente.
            */}
            {mounted.map((layer, k) => (
              <Fragment key={k}>
                <path d={layer.walls} fill="var(--tg-building)" />
                <path d={layer.roofs} fill="var(--tg-roof)" />
                {layer.shade && <path d={layer.shade} fill="var(--tg-shade)" stroke="none" />}
              </Fragment>
            ))}
            {/* Torres, puerta y torre del homenaje van delante de las casas. */}
            {stone && <path d={stone} fill="var(--tg-stone)" />}
            {keep && <path d={keep.bands} fill="var(--tg-wall)" />}
            {slate && <path d={slate} fill="var(--tg-slate)" />}
            {towerShade && <path d={towerShade} fill="var(--tg-shade)" stroke="none" />}
            {ink && <path d={ink} fill="var(--tg-edge)" stroke="none" />}
            {lines && <path d={lines} strokeWidth={INK.cross} />}
          </g>
        )}
        {trees.trees && (
          <>
            <path d={trees.trees} fill="var(--tg-tuft)" stroke="var(--tg-edge)" strokeWidth={INK.pine} />
            {fine && <path d={trees.light} fill="var(--tg-leaf)" />}
          </>
        )}
        {plants.crowns && (
          <g strokeLinecap="round">
            <path d={plants.crowns} stroke="var(--tg-tuft)" strokeWidth={BUSH_WIDTH} />
            {fine && <path d={plants.leaves} stroke="var(--tg-leaf)" strokeWidth={LEAF_WIDTH} />}
          </g>
        )}
        {shield && (
          <>
            <path d={shield} stroke="var(--tg-edge)" strokeWidth={SHIELD.edge * 2} />
            <path d={shield} fill="var(--tg-stone)" stroke="var(--tg-stone)" strokeWidth={SHIELD.rim * 2} />
            <path d={quarters} fill="var(--tg-shield)" />
          </>
        )}
      </g>
      <rect width="100" height="100" rx="4" fill="none" stroke="var(--tg-frame)" strokeWidth="1.8" />
    </g>
  );
}

/**
 * Una loseta suelta, con su SVG propio.
 *
 * - Con `label`, es una imagen con nombre (role="img" y aria-label).
 * - Sin `label` (o vacío), es decorativa: aria-hidden y nada más, para que el
 *   lector de pantalla no anuncie una imagen sin nombre.
 * - Sin `detail`, elige según el tamaño (detailFor).
 * - Con `houses`, la ciudad lleva esas casas diga lo que diga el detalle (ver TileHouses).
 * - La clase `tile-glyph` es el gancho donde cada sitio pone sus colores
 *   (las variables --tg-* de palette.ts).
 */
export function TileSvg({ t, turn = 0, size = 96, uid, label, detail, houses }: { t: BaseTile; turn?: Turn; size?: number; uid: string; label?: string; detail?: TileDetail; houses?: TileHouses }) {
  const named = Boolean(label);
  return (
    <svg viewBox="-4 -4 112 112" width={size} height={size} aria-label={named ? label : undefined} role={named ? "img" : undefined} aria-hidden={named ? undefined : "true"} className="tile-glyph">
      <TileArt t={t} turn={turn} uid={uid} detail={detail ?? detailFor(size)} houses={houses} />
    </svg>
  );
}

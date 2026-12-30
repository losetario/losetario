import { describe, expect, it } from "vitest";
import { SPOTS } from "./baked";
import { CHURCH } from "./fixtures";
import * as meeple from "./meeple";
import { FIGURE_SIZE, figureBox, figureSize, figureSpan, holdFor, MEEPLE_SIZE, meepleBox, meepleSize, meepleSpan, poseOf } from "./meeple";
import { allowSlowTests } from "./slow.fixture";
import { anchorOf, drawnAt, elementAt, labelAt, shapeOf } from "./spots";
import { anchorsOf, coverOf } from "../tools/survey";
import { BASE_TILES, layoutOf, TURNS, type TileId, type Turn } from "./tiles";

// Vuelve a medir las 332 anclas para compararlas con las guardadas.
allowSlowTests();

const labelsOf = (id: TileId) => [...new Set(layoutOf(id, 0).flat())].filter((label) => "CRFM".includes(label[0])).sort();
const every = BASE_TILES.flatMap((t) => TURNS.flatMap((turn) => labelsOf(t.id).map((label) => ({ t, turn, label, name: `${t.id} ${turn}° ${label}` }))));
/** Lo construido: nada de esto puede quedar bajo la figura de un meeple. */
const BUILT = ["tower", "keep", "gate", "shield", "church", "hamlet", "farm"] as const;
/** Las seis losetas cuyo camino es el trazo de 0.3, repuesto tal cual (ver tiles.ts, y FROM_03 en tiles.test.ts). */
const FROM_03_TILES = new Set<TileId>(["L", "W", "X", "V", "J", "K"]);
/** Las ciudades de un lado son tan bajas que el caballero no cabe adentro: pisa su propia muralla. */
const LOW_CITY = new Set(BASE_TILES.filter((t) => t.cities?.every((city) => city.kind === "cap" || city.kind === "twin")).map((t) => t.id));

describe("spots: dónde se dibuja cada meeple", () => {
  it("todo elemento de toda loseta tiene un punto en cada giro, y la tabla no trae nada de más", () => {
    for (const t of BASE_TILES) {
      expect(SPOTS[t.id], t.id).toHaveLength(4);
      for (const turn of TURNS) expect(Object.keys(SPOTS[t.id][turn / 90]).sort(), `${t.id} ${turn}°`).toEqual(labelsOf(t.id));
    }
    for (const { t, turn, label, name } of every) expect(anchorOf(t.id, turn, label), name).not.toBeNull();
  });

  it("la tabla guardada es la que mide survey.ts hoy", () => {
    for (const t of BASE_TILES) for (const turn of TURNS) for (const [label, anchor] of anchorsOf(t)[turn / 90]) expect(anchorOf(t.id, turn, label), `${t.id} ${turn}° ${label}`).toEqual(anchor);
  });

  it("no falla con datos raros: da null o el giro equivalente", () => {
    expect(anchorOf("D", 0, "C9")).toBeNull();
    expect(anchorOf("D", 0, "toString")).toBeNull();
    expect(anchorOf("D", 0, "__proto__")).toBeNull();
    expect(anchorOf("Z" as TileId, 0, "C1")).toBeNull();
    expect(anchorOf("constructor" as TileId, 0, "C1")).toBeNull();
    expect(anchorOf("D", 360 as Turn, "C2")).toEqual(anchorOf("D", 0, "C2"));
    expect(anchorOf("D", -90 as Turn, "C2")).toEqual(anchorOf("D", 270, "C2"));
    expect(anchorOf("D", 450 as Turn, "C2")).toEqual(anchorOf("D", 90, "C2"));
    // Un giro que llega como texto (de una URL, de un JSON) es el mismo giro
    expect(anchorOf("D", "180" as unknown as Turn, "C2")).toEqual(anchorOf("D", 180, "C2"));
    expect(anchorOf("D", Number.NaN as Turn, "C2")).toEqual(anchorOf("D", 0, "C2"));
  });

  it("el meeple cabe entero en la loseta, sin que nadie tenga que correrlo", () => {
    for (const { t, turn, label, name } of every) {
      const anchor = anchorOf(t.id, turn, label)!;
      const pose = poseOf(label);
      const [width, height] = meepleSpan(meepleSize(anchor.r, pose), pose);
      const box = meepleBox(anchor, pose);
      // La caja que da meepleBox es la centrada en el punto: no hubo que acotarla
      expect(box.x, name).toBeCloseTo(anchor.cx - width / 2, 6);
      expect(box.y, name).toBeCloseTo(anchor.cy - height / 2, 6);
      expect(box.x, name).toBeGreaterThanOrEqual(3);
      expect(box.y, name).toBeGreaterThanOrEqual(3);
      expect(box.x + box.width, name).toBeLessThanOrEqual(97);
      expect(box.y + box.height, name).toBeLessThanOrEqual(97);
    }
  });

  it("la holgura guardada dice justo de qué tamaño va: entre 26 y 34", () => {
    for (const { t, turn, label, name } of every) {
      const { r } = anchorOf(t.id, turn, label)!;
      const pose = poseOf(label);
      const size = meepleSize(r, pose);
      expect(size, name).toBeGreaterThanOrEqual(MEEPLE_SIZE.min);
      expect(size, name).toBeLessThanOrEqual(MEEPLE_SIZE.max);
      expect(holdFor(size, pose), name).toBe(r);
    }
  });

  it("el centro del meeple cae sobre su propio elemento, según el dibujo", () => {
    for (const { t, turn, label, name } of every) {
      if (label[0] === "M") continue;
      const { cx, cy } = anchorOf(t.id, turn, label)!;
      expect(elementAt(t.id, turn, cx, cy), name).toBe(label);
    }
  });

  it("ningún meeple tapa una torre, la puerta, la torre del homenaje, el escudo, la iglesia, el caserío ni la granja", () => {
    for (const { t, turn, label, name } of every) {
      if (label[0] === "M") continue; // el monje va en la puerta de su iglesia
      const cover = coverOf(t, turn, label);
      // La figura típica: nada, ni media celda
      for (const built of BUILT) expect(cover[built], `${name}: tapa ${built}`).toBe(0);
      // El alcance (la envolvente de tools/envelope.ts, donde caben los sprites): nada tampoco, sin excepciones
      expect(cover.touch, `${name}: su alcance roza algo construido`).toBe(0);
    }
  });

  it("el granjero queda en su pasto: casi nada de camino, de muralla o de árbol, y nada de ciudad ni de otro campo", () => {
    for (const { t, turn, label, name } of every) {
      if (label[0] !== "F") continue;
      const cover = coverOf(t, turn, label);
      // Los topes van pegados al peor caso de hoy, para que avisen si algo empeora:
      //   camino   4,3 u²  (P a 270°, F4: el rincón chico que encierra el codo abierto)
      //   muralla  9 u²    (O y P a 0°, F3: el campo entre la esquina y el codo abierto)
      //   árbol    4 u²    (P a 270°, F4: el arbusto de la tabla, en (90, 90), en ese mismo rincón)
      // El que menos pasto propio tiene debajo (O y P a 0°, F3) tiene el 96,4 % de su figura sobre su campo.
      //
      // Se apretaron el 2026-12-29, al cambiar la vara (FIGURE pasó de la silueta de los sprites
      // al heptágono de tools/envelope.ts, encogido 1 celda). Las anclas de esos peores casos no se
      // movieron (se comprobó: mismo cx, cy y r); lo que cambió es cómo se mide lo que tapan:
      //   camino   peor 2,3 → 0,8   tope 2,5 → 1
      //   muralla  peor 4,8 → 2,5   tope 5   → 3
      //   propio   peor 0,980 → 0,990   tope 0,975 → 0,985
      //
      // El camino se movió otra vez el 2026-12-29, en la etapa murallas-y-caminos del
      // dibujo 0.4 (docs/bitacora-0.4.md): el codo nuevo (una sola pieza para J, K, O,
      // P y V) le deja menos pasto al rincón del lado de adentro. Peor caso 0,8 → 1,5
      // (O y P a 180°, F3, y P a 0°, F4: el campo entre la muralla de esquina y el
      // codo), tope 1 → 1,5. La muralla y lo propio siguen bajo sus topes (peor 2,3 y
      // 0,993). Antes de mover el tope se probaron los otros puntos de retícula de la
      // esquina: con los que curvan la muralla hacia el campo, el granjero de la O a 0°
      // pisaba 19,5 de muralla; el 1,5 de la P a 0° no depende de la esquina.
      //
      // Y otra vez el 2026-12-29, en la vuelta de arreglos de esa etapa: se probaron los otros
      // codos de la retícula. El codo pasó a tener sus controles en (70, 50) y (50, 70), para que
      // ningún centro de celda de campo de la J, la K y la V quede bajo el camino (ver drawn.test.ts),
      // y la P a 0° bajó de 1,5 a 0; la O y la P a 180° siguen en 1,5. El ramal pasó a ser una
      // ondulación sin quiebre, corrida 5 hacia x = 45, y el granjero de la L a 270°, F5, quedó
      // con 2 u² de camino (antes 1). Peor caso 1,5 → 2, tope 1,5 → 2. Es el 0,5 % de su figura
      // (379 u²): no es un ancla de verdad mal, así que el trinquete se pega al peor caso nuevo.
      // La muralla y lo propio siguen bajo sus topes (peor 2,3 y 0,990).
      //
      // Y otra vez el 2026-12-29, en la etapa caminos-y-esquina (docs/bitacora-0.4.md): la O y la P
      // llevan ahora el codo abierto (controles en (90, 50) y (50, 90)), que deja chico el rincón F4,
      // y la esquina se abulta hacia el campo (`C90 20 20 90`), que angosta el F3. Los dos los da la
      // regla (el primero de su lista con el que pasan las pruebas duras). Los granjeros de esos dos
      // campos bajan de talla y pisan algo más:
      //   camino   peor 2 → 4,3 (P 270°, F4)      tope 2 → 4,3
      //   muralla  peor 2,3 → 9 (O y P 0°, F3)    tope 3 → 9
      //   árbol    peor 0 → 4 (P 270°, F4)        tope 0,5 → 4
      //   propio   peor 0,990 → 0,964 (O 0°, F3)  tope 0,985 → 0,964
      // Lo peor es el 3,5 % de su figura (9 de 258,5 u² sobre la muralla). La vara de «de verdad
      // mal» de la etapa anterior fue la banda, con el 23 %: esto no llega, así que los trinquetes
      // se pegan al peor caso nuevo y queda anotado para quien dirige. Con el codo abierto en
      // (80, 50) y (50, 80), el que sigue en la lista, la muralla bajo el granjero de la O a 0°
      // sube a 19,5 u².
      //
      // Y otra vez el 2026-12-29, en la etapa «ubicación» (docs/bitacora-0.4.md): la muralla tiene
      // medidas nuevas por el módulo (adarve 6,6 → 5,6, cara 3,2 → 2,8, su pie 6,7 → 5,6) y sus torres
      // van por regla, a 1/4 y 3/4 del largo de cada tramo. La O y la P tenían dos torres y siguen con
      // dos, pero corridas hacia el medio de la curva: de (83; 22,7) y (22,7; 83) a (78,2; 28) y
      // (28; 78,2). El granjero de la O y la P a 0°, F3, pisa menos muralla (por la muralla más
      // delgada) y el de la O y la P a 180°, F3, pisa más camino (por las torres corridas):
      //   camino   peor 4,3 → 8,3 (O y P 180°, F3)   tope 4,3 → 8,3
      //   muralla  peor 9 → 4 (O y P 0°, F3)         tope 9 → 4
      //   propio   peor 0,964 → 0,967 (P 270°, F4)   tope 0,964 → 0,967
      // Cuál de los dos cambios mueve qué se midió poniendo, solo para medir, las dos torres de la O
      // y la P en sus puntos de antes con la muralla nueva: la O y la P a 180°, F3, vuelven a 1,5 de
      // camino y la O y la P a 0°, F3, se quedan en 4 de muralla. O sea: el 8,3 lo causan las torres
      // en su sitio nuevo (a 180° quedan en (21,8; 72) y (72; 21,8), y el levantamiento corre el ancla
      // hacia el camino para esquivarlas); el 4 de muralla, la muralla más delgada.
      // El árbol sigue en 4 (P 270°, F4). El camino es el 3,2 % de su figura (8,3 de 259 u²), bajo la
      // vara del 23 % de «de verdad mal», así que el trinquete se pegó al peor caso nuevo. Queda para
      // que quien dirige decida si acepta esa subida de 4,3 a 8,3 (bitácora, etapa «ubicación»).
      // Quien dirige la aceptó al cerrar esa etapa, y pidió volver a medir con el codo nuevo.
      //
      // Medido otra vez el 2026-12-29, en la etapa «a pedido del dueño» (codo cerrado en cuarto de
      // círculo, recto con vaivén 8,9, iglesia y caserío nuevos): el peor caso sigue siendo el mismo,
      // la O y la P a 180°, F3, con 8,3 u² de camino (el codo abierto de la O y la P no cambió). Los
      // demás tampoco se movieron: muralla 4 (O y P 0°, F3), árbol 4 (P 270°, F4), propio 0,968
      // (P 270°, F4). Ningún tope cambia: ya están pegados al peor caso.
      //
      // Y otra vez el 2026-12-29, en la etapa «paisaje» (docs/bitacora-0.4.md, «paisaje»): granja, pinos
      // y arbustos dejan de ser tablas de 0.2 y salen de una regla (cuota por área libre de cada campo,
      // con aires a camino, muralla y lo construido). El arbusto de la tabla en (90, 90) de la P ya no
      // está: la regla no le da nada a ese rincón, y ningún granjero queda sobre un árbol.
      //   árbol    peor 4 → 0 (ninguno)                 tope 4 → 0,5 (dos celdas de un cuarto de u²: la
      //                                                 holgura que tenía este tope cuando el peor era 0)
      //   propio   peor 0,967 → 0,968 (O 180°, F3)      tope 0,967 → 0,968
      // Camino (8,3, O 180° F3) y muralla (4, O 0° F3) siguen igual.
      //
      // Medido otra vez el 2026-12-29, en «junta-paisaje» (docs/bitacora-0.4.md): el paisaje traído
      // sobre la geometría de «a pedido del dueño», y la granja solo en las losetas de puro camino (la U y
      // la V). Ningún peor caso cambia: camino 8,3 y propio 0,9683 (O y P 180°, F3), muralla 4 (O y P 0°,
      // F3), árbol 0 (ninguno). Ningún tope se mueve.
      expect(cover.road, `${name}: camino`).toBeLessThanOrEqual(8.3);
      expect(cover.wall, `${name}: muralla`).toBeLessThanOrEqual(4);
      expect(cover.tree, `${name}: árbol`).toBeLessThanOrEqual(0.5);
      expect(cover.city + cover.plaza + cover.grass, `${name}: ciudad, plaza u otro campo`).toBeLessThanOrEqual(0.5);
      expect(cover.own / cover.figure, `${name}: sobre su campo`).toBeGreaterThanOrEqual(0.968);
    }
  });

  it("el ladrón va sobre su camino y lo que sobra de él cae en pasto", () => {
    const below: string[] = [];
    for (const { t, turn, label, name } of every) {
      if (label[0] !== "R") continue;
      const cover = coverOf(t, turn, label);
      expect(cover.city + cover.wall + cover.plaza + cover.tree + cover.road, `${name}: ciudad, muralla, plaza, árbol u otro camino`).toBeLessThanOrEqual(0.5);
      // El ladrón es más ancho que el camino: la mitad de su figura cae en el camino y el resto en pasto.
      // Hoy hay dos topes, cada uno pegado a su peor caso, y los dos son trinquetes: 0,497 para las
      // seis losetas de los trazos de 0.3 (la L a 270°, R3: 49,80 %) y 0,501 para las otras 18 (la A
      // a 270°, R2, y la S y la T a 90° y 270°, R1: 50,18 %). Si un cambio en el dibujo los baja, hay
      // que mirar esa loseta antes de mover el tope. Lo que sigue cuenta cómo se llegó ahí, en orden;
      // el último párrafo es el que rige.
      //
      // Bajó de 0,5 a 0,497 el 2026-12-29, y no porque el ladrón quedara peor: su ancla en
      // L 270° R3 es la misma de antes, (83,1; 54,6), talla 34. Cambió la vara: FIGURE pasó de la
      // silueta de los sprites (50,3 % sobre el camino) al heptágono de tools/envelope.ts, encogido
      // 1 celda, que cubre más de la caja y deja algo más de figura sobre el pasto (49,8 %).
      // Medida con la vara vieja, esa misma ancla sigue en 50,3 %.
      // 0,497 es el tope más alto que deja pasar ese caso.
      //
      // Subió de 0,497 a 0,505 el 2026-12-29, en la etapa murallas-y-caminos del dibujo 0.4
      // (docs/bitacora-0.4.md): con los caminos nuevos el peor caso pasó a ser la D a 0°, R1,
      // con 50,6 % sobre su camino (antes 49,8 %). El trinquete se pega al peor caso nuevo.
      //
      // Bajó de 0,505 a 0,503 el 2026-12-29, en la etapa caminos-y-esquina: el recto es ahora una
      // S de dos cúbicas que sale derecha de cada borde, y el ladrón de la D a 0°, R1, sigue siendo
      // el peor caso, con 50,3 % sobre su camino (antes 50,6 %).
      //
      // Bajó de 0,503 a 0,501 el 2026-12-29, en la etapa piezas: con la iglesia nueva el ramal
      // quedó derecho (docs/bitacora-0.4.md, «piezas»), y el peor caso pasó a ser la A a 90°, R2,
      // con 50,18 % sobre su camino (antes D a 0°, R1, 50,31 %). Sigue siendo la mitad de su figura
      // sobre el camino, como todo ladrón: no es un ancla de verdad mal.
      //
      // En la etapa «a pedido del dueño» (iglesia nueva, con la puerta sobre el ramal) se volvió a
      // medir: el peor caso sigue en 50,18 %, ahora en la A a 270°, R2, empatado con 24 ladrones de
      // ramal derecho (L, S, T, W y X). La A a 90° dejó de ser el peor. El tope no cambia.
      //
      // En la etapa «ramales con el vaivén afuera» (docs/bitacora-0.4.md, «etapa extra: ramales») el ramal de la L, la W
      // y la X pasó a ondular (la S del recto a escala 0,3). Sus ladrones dejan de empatar con el peor:
      // quedan en 51,79 % o más. El peor sigue en 50,18 %, ahora de 5 ladrones (la A a 270°, R2, y la S
      // y la T a 90° y 270°, R1). El tope no cambia.
      //
      // Bajó de 0,501 a 0,497 el 2026-12-29, en la etapa «caminos del 0.3»
      // (docs/bitacora-0.4.md, «caminos del 0.3»): el dueño pidió reponer tal cual los trazos de 0.3 en
      // la L, la W, la X, la V, la J y la K (trazo de 0.3, repuesto por decisión del dueño; 0.2 lo
      // ajustó midiendo el arte del juego original). El peor caso pasa a ser otra vez la L a 270°,
      // R3, con 49,80 % sobre su camino (antes de esta etapa, el peor era 50,18 %, de la A, la S y la
      // T). Es el mismo caso y el mismo número que dejaba el trazo de 0.3 cuando el tope era 0,497:
      // sigue siendo la mitad de su figura sobre el camino, nada ajeno debajo (0 de ciudad, muralla,
      // plaza, árbol u otro camino). El trinquete se pega al peor caso nuevo, al milésimo de abajo.
      //
      // Ese 0,497 valía SOLO para las seis losetas de los trazos de 0.3 (FROM_03_TILES). Las otras
      // 18 seguían en 0,501, su tope de antes: su peor caso no cambió (50,18 %, la A a 270° R2 y la
      // S y la T a 90° y 270° R1). Y para que la excepción no creciera callada, abajo se contaba qué
      // ladrones quedaban bajo 0,501: uno solo, la L a 270°, R3.
      //
      // Al juntar esa etapa con la de la plaza cuadrada (2026-12-29) la excepción dejó de hacer
      // falta por unas horas: con las casas del caserío a 7/8 y alejadas del cruce, el ancla del
      // ladrón de la L a 270°, R3, se movía y ningún ladrón quedaba bajo 0,501.
      //
      // Volvió en «casas del cruce» (2026-12-29, a pedido del dueño): con las casas a 3/4 y junto
      // a la plaza, ese ladrón vuelve a su sitio de antes y a su 49,80 %. Es el mismo caso y el
      // mismo número de la etapa «caminos del 0.3»: la mitad de su figura sobre el camino y nada
      // ajeno debajo. La excepción vale solo para las seis losetas de los trazos de 0.3; las otras 18
      // siguen en 0,501, con su peor caso en 50,18 %. Abajo se cuenta qué ladrones quedan bajo 0,501:
      // hoy es uno solo, la L a 270°, R3.
      const floor = FROM_03_TILES.has(t.id) ? 0.497 : 0.501;
      expect(cover.own / cover.figure, `${name}: sobre su camino`).toBeGreaterThanOrEqual(floor);
      if (cover.own / cover.figure < 0.501) below.push(name);
    }
    // Excepción escrita: trazo de 0.3, repuesto tal cual por decisión del dueño (2026-12-29); 0.2
    // lo ajustó midiendo el arte del juego original. Un ladrón más bajo 0,501 hace fallar esto.
    expect(below, "ladrones bajo 0,501 (excepción de los trazos de 0.3)").toEqual(["L 270° R3"]);
  });

  it("el caballero queda dentro de su ciudad; solo en las ciudades de un lado pisa su muralla", () => {
    for (const { t, turn, label, name } of every) {
      if (label[0] !== "C") continue;
      const cover = coverOf(t, turn, label);
      expect(cover.grass + cover.road + cover.city + cover.tree, `${name}: pasto, camino u otra ciudad`).toBeLessThanOrEqual(0.5);
      // Lo que no es suelo de su ciudad es su muralla, y nada más:
      //
      //   ciudad grande      el caballero cabe entero adentro: nada de muralla
      //   ciudad de un lado  es más baja que el caballero: hasta algo más de la
      //                      mitad de su figura cae sobre su propia muralla
      //                      (el peor caso: la D a 180°, 50,4 % de muralla y 49,6 %
      //                      de ciudad). Los dos topes están pegados a ese caso:
      //                      son un trinquete, y se revisan si cambia el dibujo.
      //
      // Se apretaron el 2026-12-29, al cambiar la vara (FIGURE pasó de la silueta de
      // los sprites al heptágono de tools/envelope.ts). El ancla de la D a 180° se
      // corrió 1 unidad a la izquierda (cx 51 → 50); medida con la vara vieja quedó
      // un pelo mejor (45,35 % → 45,45 % de ciudad), así que lo que mueve el número
      // es la vara: ciudad 45,3 % → 46,2 % (tope 0,45 → 0,46), muralla 54,7 % →
      // 53,8 % (tope 0,55 → 0,54).
      //
      // Se apretaron otra vez el 2026-12-29, en la etapa murallas-y-caminos del dibujo 0.4
      // (docs/bitacora-0.4.md): la ciudad de un lado es ahora una curva pareja de hondo 22,5 y
      // el peor caso, otra vez la D a 180°, queda con 49,6 % de ciudad y 50,4 % de muralla.
      // Ciudad: tope 0,46 → 0,495. Muralla: tope 0,54 → 0,505.
      if (LOW_CITY.has(t.id)) {
        expect(cover.own / cover.figure, `${name}: sobre su ciudad`).toBeGreaterThanOrEqual(0.495);
        expect(cover.wall / cover.figure, `${name}: sobre su muralla`).toBeLessThanOrEqual(0.505);
      } else {
        expect(cover.wall, `${name}: muralla`).toBeLessThanOrEqual(0.5);
        expect(cover.own / cover.figure, `${name}: sobre su ciudad`).toBeGreaterThanOrEqual(0.99);
      }
    }
  });

  it("el monje queda en la puerta del monasterio, en cualquier giro", () => {
    for (const id of ["A", "B"] as const)
      for (const turn of TURNS) {
        const label = labelsOf(id).find((name) => name[0] === "M")!;
        expect(anchorOf(id, turn, label)).toMatchObject({ cx: CHURCH.at[0], cy: CHURCH.at[1] });
      }
  });

  it("labelAt responde con la grilla del motor, celda por celda", () => {
    for (const t of BASE_TILES) for (const turn of TURNS) layoutOf(t.id, turn).forEach((row, r) => row.forEach((label, c) => expect(labelAt(t.id, turn, c * 20 + 10, r * 20 + 10)).toBe(label)));
    expect(labelAt("D", 0, -5, 300)).toBe(layoutOf("D", 0)[4][0]);
    expect(labelAt("D", 0, 100, 100)).toBe(layoutOf("D", 0)[4][4]);
  });

  it("con una coordenada que no es un número no inventa nada: labelAt da \"\" y elementAt da null", () => {
    for (const [x, y] of [[Number.NaN, 50], [50, Number.NaN], [Infinity, 50], [50, -Infinity], [undefined as unknown as number, 50]]) {
      expect(labelAt("D", 0, x, y), `${x}, ${y}`).toBe("");
      expect(elementAt("D", 0, x, y), `${x}, ${y}`).toBeNull();
    }
  });

  it("con una loseta que no existe nadie inventa nada ni falla: \"\" o null", () => {
    // "" y "TS" "están" dentro del texto de las letras: antes labelAt respondía con la grilla de la T
    for (const odd of ["", "TS", "Z", "d", "constructor", undefined, 7]) {
      const id = odd as unknown as TileId;
      expect(labelAt(id, 0, 5, 95), String(odd)).toBe("");
      expect(elementAt(id, 0, 50, 50), String(odd)).toBeNull();
      expect(drawnAt(id, 0, 50, 50), String(odd)).toBeNull();
      expect(shapeOf(id, "C1"), String(odd)).toBeNull();
      expect(anchorOf(id, 0, "C1"), String(odd)).toBeNull();
    }
  });

  it("un punto fuera de la loseta responde por el borde más cercano, no por el primer campo de la lista", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const along of [10, 30, 50, 70, 90]) {
          const name = `${t.id} ${turn}° ${along}`;
          expect(elementAt(t.id, turn, 100.0001, along), name).toBe(elementAt(t.id, turn, 99.99, along));
          expect(elementAt(t.id, turn, 250, along), name).toBe(elementAt(t.id, turn, 99.99, along));
          expect(elementAt(t.id, turn, -3, along), name).toBe(elementAt(t.id, turn, 0, along));
          expect(elementAt(t.id, turn, along, 100), name).toBe(elementAt(t.id, turn, along, 99.99));
          expect(elementAt(t.id, turn, along, -40), name).toBe(elementAt(t.id, turn, along, 0));
        }
  });

  it("elementAt entiende cualquier giro igual que anchorOf", () => {
    for (const t of BASE_TILES)
      for (const [odd, turn] of [[-90, 270], [360, 0], [450, 90], ["180", 180]] as const)
        for (const [x, y] of [[10, 10], [50, 50], [90, 30], [30, 90]]) expect(elementAt(t.id, odd as unknown as Turn, x, y), `${t.id} ${odd}`).toBe(elementAt(t.id, turn, x, y));
  });
});

describe("meeple: de qué tamaño y dónde", () => {
  it("el tamaño va de 26 a 34 y sale de la holgura; la holgura de un tamaño lo devuelve", () => {
    for (const pose of ["standing", "lying"] as const) {
      for (let size = MEEPLE_SIZE.min; size <= MEEPLE_SIZE.max; size++) expect(meepleSize(holdFor(size, pose), pose)).toBe(size);
      expect(meepleSize(0, pose)).toBe(26);
      expect(meepleSize(99, pose)).toBe(34);
    }
    expect(poseOf("F3")).toBe("lying");
    expect(["C1", "R2", "M5"].map(poseOf)).toEqual(["standing", "standing", "standing"]);
  });

  it("la caja va centrada en el punto, nunca a menos de 3 del borde, y crece desde el centro", () => {
    expect(meepleBox({ cx: 50, cy: 50, r: holdFor(34, "standing") }, "standing")).toEqual({ x: 50 - (34 * 76) / 96 / 2, y: 33, width: (34 * 76) / 96, height: 34 });
    expect(meepleBox({ cx: 50, cy: 50, r: holdFor(30, "lying") }, "lying")).toEqual({ x: 37.25, y: 37.25, width: 25.5, height: 25.5 });
    const cornered = meepleBox({ cx: 2, cy: 99, r: holdFor(26, "standing") }, "standing");
    expect(cornered.x).toBe(3);
    expect(cornered.y + cornered.height).toBe(97);
    const big = meepleBox({ cx: 50, cy: 50, r: holdFor(30, "standing") }, "standing", 1.4);
    expect(big.height).toBeCloseTo(42);
    expect(big.y + big.height / 2).toBeCloseTo(50);
  });
  it("los nombres figure* son los de verdad y los meeple* son alias: el mismo valor, no una copia", () => {
    expect(meepleBox).toBe(figureBox);
    expect(meepleSize).toBe(figureSize);
    expect(meepleSpan).toBe(figureSpan);
    expect(MEEPLE_SIZE).toBe(FIGURE_SIZE);
    // Y el archivo no exporta nada más que estos y sus vecinos de siempre
    expect(Object.keys(meeple).sort()).toEqual(["FIGURE_SIZE", "figureBox", "figureSize", "figureSpan", "holdFor", "MEEPLE_SIZE", "meepleBox", "meepleSize", "meepleSpan", "poseOf"].sort());
  });

  it("la proporción de la caja queda congelada: 76:96 de pie, cuadrada de lado tamaño × 0,85 acostada", () => {
    //   de pie                acostada
    //   ┌──┐ alto = tamaño    ┌────┐
    //   │  │ ancho = ×76/96   │    │ lado = tamaño × 0,85
    //   └──┘                  └────┘
    // Se prueba con tamaños de dentro y de fuera de 26–34 (con `scale`, figureBox pide otros).
    for (const size of [1, 13, 26, 27.5, 30, 34, 42.5, 54.4, 100]) {
      expect(figureSpan(size, "standing"), `de pie ${size}`).toEqual([(size * 76) / 96, size]);
      expect(figureSpan(size, "lying"), `acostada ${size}`).toEqual([size * 0.85, size * 0.85]);
    }
    expect(FIGURE_SIZE).toEqual({ min: 26, max: 34 });
    // La caja de figureBox sale de esa misma proporción, en cualquier escala
    for (const scale of [1, 1.25, 1.6]) {
      const standing = figureBox({ cx: 50, cy: 50, r: holdFor(30, "standing") }, "standing", scale);
      expect(standing.width / standing.height).toBeCloseTo(76 / 96, 10);
      const lying = figureBox({ cx: 50, cy: 50, r: holdFor(30, "lying") }, "lying", scale);
      expect(lying.width).toBe(lying.height);
      expect(lying.width).toBeCloseTo(30 * scale * 0.85, 10);
    }
  });
});

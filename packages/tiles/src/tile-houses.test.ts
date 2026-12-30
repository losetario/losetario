import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fewHousesOf, housesOf } from "./scenery";
import { houses as drawHouses, townLayers } from "./shapes";
import { BASE_TILES, tileById, TURNS, type BaseTile, type Turn } from "./tiles";
import { TileArt, tileDrawing, TileSvg, type TileDetail, type TileHouses } from "./TileArt";

// Las casas de la ciudad, pedidas aparte del detalle (la prop `houses`).
//
//                      town                 village
//   detail="full"      full                 ★ la aldea con el detalle fino
//   detail="mini"      mini                 igual a micro
//   detail="micro"     igual a mini         micro
//
// Lo que se cuida aquí:
//   1. sin `houses`, full, mini y micro salen como siempre (que sean los de
//      siempre, letra por letra, lo fijan las huellas de markup-hashes.test.ts);
//   2. la ★ es el full con las casas de la aldea, y nada más cambia;
//   3. las otras casillas no inventan un dibujo: son uno de los tres de siempre.
const render = (t: BaseTile, turn: Turn, detail?: TileDetail, houses?: TileHouses) =>
  renderToStaticMarkup(createElement("svg", null, createElement(TileArt, { t, turn, uid: "u", detail, houses })));
const every = BASE_TILES.flatMap((t) => TURNS.map((turn) => ({ t, turn, name: `${t.id} ${turn}°` })));
/**
 * Las capas del dibujo donde entran las casas: sus muros, sus techos y el muro
 * del costado; y desde «pueblo-montado», las capas aparte del pueblo
 * (`mounted`, las casas que tapan el muro de otra, que la aldea no lleva).
 */
const HOUSE_LAYERS = ["building", "roofs", "shade", "mounted"] as const;

describe("houses: sin decir nada, manda el detalle", () => {
  it("decir las casas que el detalle ya trae no cambia una letra", () => {
    for (const { t, turn, name } of every) {
      expect(render(t, turn, "full", "town"), `${name} full`).toBe(render(t, turn, "full"));
      expect(render(t, turn, "mini", "town"), `${name} mini`).toBe(render(t, turn, "mini"));
      expect(render(t, turn, "micro", "village"), `${name} micro`).toBe(render(t, turn, "micro"));
      // Sin detalle es el completo, con o sin casas dichas
      expect(render(t, turn, undefined, "town"), `${name} sin detalle`).toBe(render(t, turn, "full"));
    }
  });

  it("unas casas que no existen son como no decir nada: valen las del detalle", () => {
    const t = tileById("C");
    for (const odd of ["aldea", "VILLAGE", "village ", "", null, 0, 3, true, {}] as unknown as TileHouses[]) {
      for (const detail of ["full", "mini", "micro"] as const) {
        expect(render(t, 90, detail, odd), `${String(odd)} ${detail}`).toBe(render(t, 90, detail));
        // Y no dejan guardado un dibujo aparte: es el mismo objeto
        expect(tileDrawing(t, 90, detail, odd), `${String(odd)} ${detail}`).toBe(tileDrawing(t, 90, detail));
      }
    }
  });
});

describe("houses: las casillas que repiten un dibujo de siempre", () => {
  it("micro con el pueblo es la mini, y mini con la aldea es la micro", () => {
    for (const { t, turn, name } of every) {
      expect(render(t, turn, "micro", "town"), name).toBe(render(t, turn, "mini"));
      expect(render(t, turn, "mini", "village"), name).toBe(render(t, turn, "micro"));
    }
  });

  it("y comparten lo guardado: no se calcula dos veces el mismo dibujo", () => {
    for (const { t, turn, name } of every) {
      expect(tileDrawing(t, turn, "micro", "town"), name).toBe(tileDrawing(t, turn, "mini"));
      expect(tileDrawing(t, turn, "mini", "village"), name).toBe(tileDrawing(t, turn, "micro"));
      expect(tileDrawing(t, turn, "full", "town"), name).toBe(tileDrawing(t, turn, "full"));
      expect(tileDrawing(t, turn, "micro", "village"), name).toBe(tileDrawing(t, turn, "micro"));
    }
  });
});

describe("houses: la aldea con el detalle fino (full + village)", () => {
  it("es el full con las casas cambiadas: todas las demás capas son las mismas", () => {
    for (const { t, turn, name } of every) {
      const full = tileDrawing(t, turn, "full");
      const mixed = tileDrawing(t, turn, "full", "village");
      for (const layer of Object.keys(full) as (keyof typeof full)[]) {
        if ((HOUSE_LAYERS as readonly string[]).includes(layer)) continue;
        expect(mixed[layer], `${name}, capa ${layer}`).toEqual(full[layer]);
      }
      // Trae el detalle fino: si el full lo tiene, la mezcla también
      expect(mixed.fine, name).toBe(true);
    }
  });

  it("los muros y los techos son los de la micro, letra por letra", () => {
    for (const { t, turn, name } of every) {
      const micro = tileDrawing(t, turn, "micro");
      const mixed = tileDrawing(t, turn, "full", "village");
      expect(mixed.building, name).toBe(micro.building);
      expect(mixed.roofs, name).toBe(micro.roofs);
    }
  });

  it("la sombra de las casas es la de la aldea y no la del pueblo", () => {
    for (const { t, turn, name } of every) {
      const village = drawHouses(fewHousesOf(t, turn)).shade;
      // El pueblo en el trío compartido es su capa 0; las otras van aparte (`mounted`), y la aldea no las lleva
      const town = townLayers(housesOf(t, turn))[0].shade;
      expect(tileDrawing(t, turn, "full", "village").mounted, name).toEqual([]);
      const mixed = tileDrawing(t, turn, "full", "village").shade || "";
      const full = tileDrawing(t, turn, "full").shade || "";
      // Lo que no son casas del pueblo (iglesia, granja, caserío) sigue igual
      expect(mixed.replace(village, ""), name).toBe(full.replace(town, ""));
      if (village) expect(mixed, name).toContain(village);
      if (town && town !== village) expect(mixed, name).not.toContain(town);
    }
  });

  it("es un dibujo nuevo donde la aldea y el pueblo son distintos, y el full de siempre donde la loseta no tiene casas", () => {
    for (const { t, turn, name } of every) {
      const town = housesOf(t, turn);
      const village = fewHousesOf(t, turn);
      const same = town.length === 0 && village.length === 0;
      if (same) expect(render(t, turn, "full", "village"), name).toBe(render(t, turn, "full"));
      else {
        expect(render(t, turn, "full", "village"), name).not.toBe(render(t, turn, "full"));
        expect(render(t, turn, "full", "village"), name).not.toBe(render(t, turn, "micro"));
      }
    }
    // Que la lista no esté vacía por los dos lados: hay losetas con casas y sin ellas
    expect(every.some(({ t, turn }) => housesOf(t, turn).length > 0)).toBe(true);
    expect(every.some(({ t, turn }) => housesOf(t, turn).length === 0 && fewHousesOf(t, turn).length === 0)).toBe(true);
  });

  it("nunca pesa más que el full: la aldea lleva menos casas que el pueblo", () => {
    for (const { t, turn, name } of every) expect(render(t, turn, "full", "village").length, name).toBeLessThanOrEqual(render(t, turn, "full").length);
  });

  it("las 72 losetas de la caja no pasan de 202,9 KB de SVG, y pesan al menos un 15 % menos que el full", () => {
    // Como en tile-art.test.ts: el peor de los cuatro giros, porque girar cambia qué decimales salen.
    //
    // Subió de 203 a 204 KB el 2026-12-29, en la etapa «paisaje» del dibujo 0.4
    // (docs/bitacora-0.4.md, sección «paisaje»): granja, pinos y arbustos salen de una regla en vez de una tabla, y
    // la regla pone granja en 9 losetas (antes 2) y 15 pinos (antes 8), aunque menos arbustos (19, antes
    // 38). Con las copias de la caja eso suma: 195 392 → 203 507 bytes en el peor giro. El otro tope (un
    // sexto menos que el full) sigue cumpliéndose sin tocarlo.
    //
    // Bajó de 204 000 a 203 100 el 2026-12-29, en la etapa «paisaje-2» (la misma bitácora): la granja pide
    // ahora la cuota de legibilidad de los árboles y descuenta su sitio de las cuotas de su campo. Quedan 8
    // granjas (sale la X) y 14 pinos (la A pierde uno): 203 507 → 203 056 bytes en el peor giro. No vuelve a
    // 203 000 porque el peor caso nuevo pasa ese número; se pega al peor caso nuevo, al centenar de arriba.
    //
    // Bajó de 203 100 a 199 600 el 2026-12-29, en la etapa «junta-paisaje» (docs/bitacora-0.4.md): al
    // juntar el paisaje con la geometría nueva (codo, recto, iglesia y caserío de «a pedido del dueño»), el
    // peor giro con la regla de paisaje-2 medía 202 526 bytes; con la tercera regla de la granja (solo en
    // losetas de puro camino: quedan la U y la V, salen la A, la D, la J, la K y la W; la L ya no la tenía,
    // la había perdido con la geometría nueva) baja a 199 530. Se pega al peor caso nuevo, al centenar de
    // arriba. El otro tope (un sexto menos que el full) pasa sin tocarlo.
    //
    // Bajó de 199 600 a 199 000 el 2026-12-29, en la etapa «ajustes de la comparación: ramales y cruce»
    // (docs/bitacora-0.4.md): el caserío de la L, la W y la X perdió el pozo y la plaza bajó de 8H a 6H.
    // El peor giro pasa de 199 530 a 198 996 bytes; se pega al peor caso nuevo, al centenar de arriba. El
    // full baja de 227 514 a 226 987 y la razón queda en 0,877, bajo el 0,88 de siempre.
    //
    // Subió de 199 000 a 200 800 el 2026-12-29, en la etapa «ramales con el vaivén afuera»
    // (docs/bitacora-0.4.md, «etapa extra: ramales»): el ramal de la L, la W y la X pasó de una línea derecha
    // (`M50 100V50`) a la S del recto a escala 0,3 más su tramo derecho, dos cúbicas más por brazo, y
    // los campos, las anclas y las matas que lo siguen también se escriben más largos. El peor giro
    // pasa de 198 996 a 200 735 bytes; se pega al peor caso nuevo, al centenar de arriba. El full
    // sube a 228 648 y la razón queda en 0,878 (0,8779), bajo el 0,88 de siempre, que no se toca.
    // (Esas cifras son de la copia de esa etapa, sin las casas montadas; al juntar quedan las del
    // último párrafo, y el 0,88 ya no rige: rige el 0,85 de «pueblo-montado».)
    //
    // El otro tope era 0,85 del full («un sexto menos») hasta la etapa «pueblo» del dibujo 0.4. En
    // «pueblo-2» el pueblo deja de llenar la ciudad y sale de una cuota: 744 casas en los cuatro giros
    // (antes 1000), de 1, 3/4 y 1/2. El full pesa menos y la aldea no cambió, así que la razón entre
    // los dos sube. Al juntar las etapas (2026-12-29) se midió de nuevo: la aldea pesa 199 530 bytes y el full 227 514 (0,877), y el tope pasa a 0,88. Lo que la prueba
    // cuida sigue igual: la aldea ahorra peso frente al pueblo. En «ajustes-pueblo» (lo que sobra de
    // los tercios va a las casas grandes; las mismas 744) el full baja a 227 430 y la razón queda en
    // 0,877 (0,8773): ningún tope cambia.
    //
    // Bajó de 0,88 a 0,85 en «pueblo-montado» (docs/bitacora-0.4.md, «etapa extra: pueblo montado»): las casas del
    // pueblo pueden montarse y son 864 en vez de 744; el full sube de 226 903 a 236 039 bytes y la
    // aldea sigue en 198 996, así que la razón baja de 0,877 a 0,843. Se pega al peor caso nuevo, a
    // la centésima de arriba. El tope de 199 000 no cambia: la aldea no se tocó.
    //
    // Con el ramal ondulado de los cruces (docs/bitacora-0.4.md, «etapa extra: ramales») la
    // aldea sube de 198 996 a 200 735 bytes: el tope pasa de 199 000 a 200 800. Al juntar las dos
    // etapas el full queda en 237 784 y la razón en 0,844: el 0,85 no cambia.
    //
    // Subió de 200 800 a 201 000 en la etapa «ultima» (docs/bitacora-0.4.md, «ultima: la I y la
    // plaza»): la plaza del cruce pasa de un círculo a un cuadrado de esquinas redondeadas (más largo
    // de escribir) y la I pierde su muro común y dos de sus cinco torres (quedan tres). El peor giro pasa de 200 735 a 200 921
    // bytes; se pega al peor caso nuevo, al centenar de arriba. El full sube a 238 014 y la razón
    // queda en 0,844 (0,8442): el 0,85 no cambia.
    // Subió de 200 800 a 202 500 el 2026-12-29, en la etapa «caminos del 0.3»
    // (docs/bitacora-0.4.md, «caminos del 0.3»): la L, la W, la X, la V, la J y la K vuelven a sus trazos de
    // 0.3 (trazo de 0.3, repuesto tal cual por decisión del dueño; 0.2 lo ajustó midiendo el arte del
    // juego original), más largos de escribir que las piezas de 0.4. El peor giro pasa de 200 735 a
    // 202 443 bytes; se pega al peor caso nuevo, al centenar de arriba. El full sube de 237 784 a
    // 239 465 y la razón queda en 0,845 (0,8454): el 0,85 no cambia.
    const weigh = (houses?: TileHouses) =>
      Math.max(...TURNS.map((turn) => BASE_TILES.reduce((sum, t) => sum + t.count * renderToStaticMarkup(createElement(TileArt, { t, turn, uid: "u", detail: "full", houses })).length, 0)));
    // Al juntar las dos etapas (2026-12-29) el peor giro queda en 202 804 bytes: el tope pasa a
    // 202 900, al centenar de arriba. El full queda en 239 889 y la razón en 0,845 (0,8454).
    // En «casas del cruce» baja a 202 744 (full 239 811, razón 0,8454); el tope no cambia.
    expect(weigh("village")).toBeLessThan(202_900);
    expect(weigh("village")).toBeLessThan(weigh() * 0.85);
  });

  it("se guarda aparte, por giro, y se calcula una sola vez", () => {
    const t = tileById("C");
    expect(tileDrawing(t, 0, "full", "village")).toBe(tileDrawing(t, 0, "full", "village"));
    expect(tileDrawing(t, 0, "full", "village")).not.toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, "full", "village")).not.toBe(tileDrawing(t, 0, "micro"));
    expect(tileDrawing(t, 0, "full", "village")).not.toEqual(tileDrawing(t, 90, "full", "village"));
    // Un giro raro con casas dichas tampoco ensucia lo guardado
    expect(tileDrawing(t, 450 as Turn, "full", "village")).toBe(tileDrawing(t, 90, "full", "village"));
  });
});

describe("houses en TileSvg", () => {
  const t = tileById("C");
  const svg = (size: number, detail?: TileDetail, houses?: TileHouses) => renderToStaticMarkup(createElement(TileSvg, { t, uid: "s", label: "C", size, detail, houses }));
  const inner = (detail: TileDetail, houses?: TileHouses) => renderToStaticMarkup(createElement(TileArt, { t, uid: "s", detail, houses }));

  it("pasa las casas tal cual, elija el detalle por tamaño o se lo digan", () => {
    // 96 px elige full: con la aldea, es la mezcla
    expect(svg(96, undefined, "village")).toContain(inner("full", "village"));
    expect(svg(96, undefined, "village")).not.toContain(inner("full"));
    // 40 px elige micro: con el pueblo, es la mini
    expect(svg(40, undefined, "town")).toContain(inner("mini"));
    expect(svg(40, "full", "village")).toContain(inner("full", "village"));
  });

  it("sin casas dichas sigue como antes", () => {
    expect(svg(96)).toContain(inner("full"));
    expect(svg(40)).toContain(inner("micro"));
  });
});

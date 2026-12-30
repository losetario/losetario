import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BASE, compareScores, contrast, CRITERIA, criteriaFor, DERIVED_STEP, EDGE_MARGIN, hexToRgb, hslToRgb, lightness, MIN, MIN_COLOR_2, nearEdge, nightDrop, over, rebuildPalette, rgbToHex, rgbToHsl, shadeFor, shiftLightness, SOLVED, V01_DAY, V01_NIGHT } from "../tools/color";
import { cssVariables, DAY, inlineColors, NIGHT } from "./palette";
import { TileArt, type TileDetail } from "./TileArt";
import { TileBack } from "./TileBack";
import { BASE_TILES, TURNS } from "./tiles";

/** Las 24 losetas en sus cuatro giros, con un detalle: todo lo que el paquete puede llegar a dibujar. */
const everything = (detail: TileDetail) => BASE_TILES.flatMap((t) => TURNS.map((turn) => renderToStaticMarkup(createElement(TileArt, { t, turn, uid: t.id, detail })))).join("");
const full = everything("full");
const mini = everything("mini");
const micro = everything("micro");
const variablesIn = (svg: string) => [...new Set([...svg.matchAll(/var\((--[^)]*)\)/g)].map(([, name]) => name))].sort();

describe("los colores", () => {
  it("son exactamente las variables que usa el dibujo, de día y de noche, en cualquier giro", () => {
    expect(variablesIn(full)).toEqual(Object.keys(DAY).sort());
    expect(Object.keys(NIGHT)).toEqual(Object.keys(DAY));
    // Girar no trae un color nuevo: sin girar ya salen todos
    const upright = BASE_TILES.map((t) => renderToStaticMarkup(createElement(TileArt, { t, uid: t.id }))).join("");
    expect(variablesIn(upright)).toEqual(variablesIn(full));
  });

  it("la mini no usa ninguna variable que no esté en la paleta (usa menos: sin sombras ni brillos)", () => {
    const used = variablesIn(mini);
    for (const name of used) expect(Object.keys(DAY), name).toContain(name);
    expect(used.length).toBeLessThan(Object.keys(DAY).length);
    expect(used).not.toContain("--tg-shade");
  });

  it("la micro usa las mismas variables que la mini: cambia cuántas casas hay, no de qué color son", () => {
    expect(variablesIn(micro)).toEqual(variablesIn(mini));
  });

  it("todas las variables son --tg-algo, y cada una tiene su color de día y de noche", () => {
    for (const [name, color] of [...Object.entries(DAY), ...Object.entries(NIGHT)]) {
      expect(name).toMatch(/^--tg-[a-z-]+$/);
      // Un color de verdad: #rrggbb, o rgba(…) para la sombra, que es translúcida
      expect(color, name).toMatch(/^#[0-9a-f]{6}$|^rgba\(\d+, \d+, \d+, [\d.]+\)$/i);
    }
  });

  it("ningún color va escrito a mano en el dibujo: todo relleno y todo trazo es una variable de la paleta, o none", () => {
    // Un color suelto (#fff, red…) no cambiaría de noche ni lo vería inlineColors.
    for (const svg of [full, mini, micro]) {
      const values = [...svg.matchAll(/ (?:fill|stroke)="([^"]*)"/g)].map(([, value]) => value);
      expect(values.length).toBeGreaterThan(1000);
      for (const value of new Set(values)) expect(value).toMatch(/^var\(--tg-[a-z-]+\)$|^none$/);
      // y ningún otro atributo trae un color
      expect(svg).not.toMatch(/(?:stop-color|flood-color|color)="/);
    }
  });

  it("escritos en el SVG no dejan ninguna variable suelta, ni de día ni de noche, en ninguno de los tres detalles", () => {
    for (const svg of [full, mini, micro]) {
      expect(inlineColors(svg)).not.toContain("var(");
      expect(inlineColors(svg, NIGHT)).not.toContain("var(");
    }
    expect(inlineColors(full, NIGHT)).toContain(NIGHT["--tg-grass"]);
    expect(() => inlineColors("var(--tg-nuevo)")).toThrow(expect.objectContaining({ name: "TilesError", code: "missing-color" }));
  });

  it("salen como texto CSS, una variable por línea", () => {
    const lines = cssVariables(DAY).split("\n");
    expect(lines[0]).toBe(`--tg-grass: ${DAY["--tg-grass"]};`);
    expect(lines).toHaveLength(Object.keys(DAY).length);
    for (const [name, color] of Object.entries(NIGHT)) expect(cssVariables(NIGHT)).toContain(`${name}: ${color};`);
  });

  it("el reverso es la excepción: lleva sus colores escritos, porque va a los EPUB", () => {
    const back = renderToStaticMarkup(createElement(TileBack, {}));
    expect(back).not.toContain("var(");
    expect(back).toMatch(/fill="#[0-9a-f]{6}"/);
  });
});

// La paleta 0.4 sale de una regla (tools/color.ts, docs/bitacora-0.4.md, sección «color»):
// cada tono parte de su valor de 0.1 y mueve solo la claridad HSL, de a un
// punto, hasta el primer paso que cumple los criterios de contraste: los pares
// vecinos del brief (§5) con un solo umbral de 1,3 de día y de noche (decisión
// de ajustes-color; el brief pedía 1,5 de día), y la tinta en 3 y no en 4,5
// (decisión de color-2). Si cumple en los dos sentidos, gana la paleta entera
// que mueve menos tonos de 0.1 (etapa color-2; el orden completo, más abajo).
//
//   0.1 ──▶ regla ──▶ DAY / NIGHT        estas pruebas rehacen la cuenta y
//                                          comparan, tono por tono
describe("la paleta 0.4: de dónde sale cada tono", () => {
  const rebuilt = rebuildPalette();
  const sides = [
    ["día", DAY, rebuilt.day, V01_DAY],
    ["noche", NIGHT, rebuilt.night, V01_NIGHT],
  ] as const;

  it("las claves no cambian: mismos nombres, mismo orden, de día y de noche (API pública)", () => {
    const keys = [
      "--tg-grass", "--tg-grass-deep", "--tg-grass-lit", "--tg-tuft", "--tg-leaf", "--tg-city", "--tg-city-deep",
      "--tg-stone", "--tg-wall", "--tg-slate", "--tg-shield", "--tg-straw", "--tg-road", "--tg-road-edge", "--tg-edge",
      "--tg-shade", "--tg-frame", "--tg-depth", "--tg-building", "--tg-roof",
    ];
    expect(Object.keys(DAY)).toEqual(keys);
    expect(Object.keys(NIGHT)).toEqual(keys);
  });

  it("DAY y NIGHT son exactamente lo que da la regla", () => {
    for (const [, palette, solution] of sides) {
      for (const key of Object.keys(DAY) as (keyof typeof DAY)[]) expect(palette[key], key).toBe(solution.palette[key]);
    }
  });

  it("la base nuestra es la de 0.1, sin cambio, de día y de noche (brief §5)", () => {
    for (const [, palette, , v01] of sides) for (const key of BASE) expect(palette[key], key).toBe(v01[key]);
  });

  it("los umbrales son los escritos aquí, no solo los de la herramienta", () => {
    // Rellenos vecinos: 1,3 de día y de noche. Antes (brief §5 y etapas
    // «color» y color-2) era 1,5 de día y 1,3 de noche. Quien dirige lo dejó en
    // un solo umbral al comparar con las losetas originales (ajustes-color):
    // el brief ya da por legible 1,3 de noche, lo que basta de noche basta de
    // día, y entre pasto y ciudad corre además la muralla con su tinta. Con 1,5
    // la ciudad bajaba 27 puntos (#ae812f); con 1,3 queda la de 0.1.
    // La tinta: 3 de día y de noche. Antes (etapa «color») era 4,5 y 4,5, el
    // umbral de WCAG para texto. Quien dirige lo bajó a 3 al ver la lámina
    // (etapa color-2): un contorno es un objeto gráfico, y para eso WCAG
    // (criterio 1.4.11) pide 3:1. Lo demás del criterio no cambia: también se
    // mide con la sombra encima.
    expect(MIN).toEqual({ pair: { day: 1.3, night: 1.3 }, ink: { day: 3, night: 3 } });
    for (const c of CRITERIA) {
      const expected = c.id.startsWith("T ") ? { day: 3, night: 3 } : { day: 1.3, night: 1.3 };
      expect(c.min, c.id).toEqual(expected);
    }
    // Los de color-2, que solo sirven para rehacer aquella cuenta como «antes»
    expect(MIN_COLOR_2).toEqual({ pair: { day: 1.5, night: 1.3 }, ink: { day: 3, night: 3 } });
    // Pegado al blanco o al negro: a menos de 2 puntos de L
    expect(EDGE_MARGIN).toBe(2);
  });

  it("cada criterio de contraste se cumple (pares en 1,3, tinta en 3), salvo los que solo podría arreglar la base", () => {
    // La excepción: el pino (matas) contra su contorno de tinta. Los dos son
    // base nuestra y no se tocan (punto 6 de la bitácora). Sus números, de día
    // y de noche, quedan fijados aquí. La mitad clara del pino (hojas: 3,69 y
    // 3,40) era excepción con la tinta en 4,5; con 3 ya cumple y salió.
    const exceptions = { "T tinta/tuft": [2.27, 2.2] } as Record<string, [number, number]>;
    for (const [side, palette, solution] of sides) {
      const mode = side === "día" ? "day" : "night";
      for (const c of CRITERIA) {
        const value = c.value(palette);
        if (c.id in exceptions) {
          expect(value, `${c.id} ${side}`).toBeLessThan(c.min[mode]);
          expect(value, `${c.id} ${side}`).toBeCloseTo(exceptions[c.id][mode === "day" ? 0 : 1], 2);
        } else expect(value, `${c.id} ${side}`).toBeGreaterThanOrEqual(c.min[mode]);
      }
      expect(solution.exceptions.map((e) => e.id).sort()).toEqual(Object.keys(exceptions).sort());
    }
    // pasto y ciudad: 1,01 en 0.2; 1,525 de día y 1,463 de noche con 1,5 (color-2);
    // ahora 1,319 de día y 1,472 de noche, la ciudad de 0.1 sin mover
    expect(contrast(DAY["--tg-grass"], DAY["--tg-city"])).toBeCloseTo(1.319, 3);
    expect(contrast(NIGHT["--tg-grass"], NIGHT["--tg-city"])).toBeCloseTo(1.472, 3);
    // Los otros tres pares de día, los que más se acercaron al umbral: C2 1,497,
    // C3 1,329, C4 1,975 (con 1,5 eran 3,01, 2,67 y 1,98)
    const byId = (id: string) => CRITERIA.find((c) => c.id === id)!;
    expect(byId("C2 ciudad/camino").value(DAY)).toBeCloseTo(1.497, 3);
    expect(byId("C3 ciudad/muro de casa").value(DAY)).toBeCloseTo(1.329, 3);
    expect(byId("C4 pasto/camino").value(DAY)).toBeCloseTo(1.975, 3);
  });

  it("los derivados salen de su fórmula, rehecha aquí a mano", () => {
    const D = DERIVED_STEP;
    expect(D).toBe(4);
    for (const [, p, , v01] of sides) {
      expect(p["--tg-grass-deep"]).toBe(shiftLightness(v01["--tg-grass"], -D));
      expect(p["--tg-grass-lit"]).toBe(shiftLightness(v01["--tg-grass"], D));
      expect(p["--tg-city-deep"]).toBe(shiftLightness(p["--tg-city"], -D));
      expect(p["--tg-shade"]).toBe(shadeFor(v01["--tg-edge"], p["--tg-building"]));
      // la sombra es la tinta: mismos canales, solo cambia el alfa
      expect(p["--tg-shade"].startsWith(`rgba(${hexToRgb(v01["--tg-edge"]).join(", ")}, `)).toBe(true);
      expect(lightness(p["--tg-building"]) - rgbToHsl(over(p["--tg-shade"], p["--tg-building"]))[2]).toBeGreaterThanOrEqual(D);
    }
    // La pizarra sale del azul del escudo, +24; la paja, del oro de 0.1, sin mover
    expect(DAY["--tg-slate"]).toBe(shiftLightness(V01_DAY["--tg-shield"], 24));
    expect(NIGHT["--tg-slate"]).toBe(shiftLightness(V01_NIGHT["--tg-shield"], 24));
    expect(DAY["--tg-straw"]).toBe(V01_DAY["--tg-gold"]);
    expect(NIGHT["--tg-straw"]).toBe(V01_NIGHT["--tg-gold"]);
    expect(DAY["--tg-shade"]).toBe("rgba(74, 53, 25, 0.1)");
  });

  it("de noche, lo que de día se movió es el día nuevo con N = 11 puntos menos, y N es la mediana de 0.1", () => {
    expect(nightDrop()).toBe(11);
    for (const key of SOLVED) {
      const moved = rebuilt.day.steps[key] !== 0;
      if (key === "--tg-slate" || key === "--tg-straw") continue;
      // L₀ + k − 11 desde el tono de 0.1, sin pasar por el hex redondeado del día
      const k = rebuilt.day.steps[key];
      expect(rebuilt.night.start[key], key).toBe(moved ? shiftLightness(V01_DAY[key as keyof typeof V01_DAY], k - 11) : V01_NIGHT[key as keyof typeof V01_NIGHT]);
      // y guarda el matiz del tono de 0.1 (contar sobre el hex redondeado lo perdía cerca del blanco)
      if (moved) expect(Math.abs(rgbToHsl(hexToRgb(NIGHT[key]))[0] - rgbToHsl(hexToRgb(V01_DAY[key as keyof typeof V01_DAY]))[0]), key).toBeLessThan(1.5);
    }
    // Ninguno tuvo que moverse más de noche, y de día solo se movieron la teja
    // y la pizarra (con 1,5 se movía también la ciudad)
    for (const key of SOLVED) expect(rebuilt.night.steps[key], key).toBe(0);
    expect(SOLVED.filter((key) => key !== "--tg-slate" && rebuilt.day.steps[key] !== 0)).toEqual(["--tg-roof"]);
    // La ciudad de noche es, entonces, la noche de 0.1
    expect(NIGHT["--tg-city"]).toBe(V01_NIGHT["--tg-city"]);
  });

  it("solo se movió la claridad: matiz y saturación son los del tono de partida", () => {
    // El hex es exactamente el color HSL con el matiz y la saturación de
    // partida y la claridad corrida, rehecho aquí a mano; y además, sobre el
    // hex, matiz y saturación a menos de 1,5. En la etapa «color» esa
    // tolerancia se saltaba sobre L 95, porque camino y muro de casa quedaban
    // casi blancos y el redondeo deja ahí una saturación sin sentido. Con la
    // paleta de color-2 ningún tono rehecho pasa de L 95 (el más claro, la
    // piedra, está en 90,8), así que la tolerancia vuelve a valer para todos.
    for (const [, p, solution] of sides) {
      for (const key of SOLVED) {
        const [h0, s0, l0] = rgbToHsl(hexToRgb(solution.start[key]));
        const k = solution.steps[key];
        expect(p[key], key).toBe(rgbToHex(hslToRgb([h0, s0, Math.min(100, Math.max(0, l0 + k))])));
        const [h, s, l] = rgbToHsl(hexToRgb(p[key]));
        expect(l, key).toBeLessThanOrEqual(95);
        expect(Math.abs(h - h0), key).toBeLessThan(1.5);
        expect(Math.abs(s - s0), key).toBeLessThan(1.5);
      }
    }
  });

  it("cada tono movido quedó en el primer paso: un paso antes, algo de lo suyo fallaba", () => {
    const steps = rebuilt.day.steps;
    expect(steps).toEqual({
      "--tg-city": 0, "--tg-road": 0, "--tg-building": 0, "--tg-stone": 0, "--tg-wall": 0, "--tg-roof": 8, "--tg-slate": 24, "--tg-straw": 0, "--tg-road-edge": 0,
    });
    for (const key of SOLVED) {
      const k = steps[key];
      if (k === 0) continue;
      const before = { ...DAY, [key]: shiftLightness(rebuilt.day.start[key], k - Math.sign(k)) } as Record<string, string>;
      // los derivados se recalculan con el tono de un paso antes
      before["--tg-city-deep"] = shiftLightness(before["--tg-city"], -DERIVED_STEP);
      before["--tg-shade"] = shadeFor(DAY["--tg-edge"], before["--tg-building"]);
      const mine = CRITERIA.filter((c) => c.mover === key);
      expect(mine.some((c) => c.value(before) < c.min.day), key).toBe(true);
    }
  });

  it("con el umbral único de 1,3 ningún tono tiene que elegir sentido: la ciudad de 0.1 ya cumple", () => {
    // Con 1,5 de día la ciudad de 0.1 no cumplía (1,319) y se abría en dos
    // (+7 y −27, ver la prueba siguiente). Con 1,3 cumple sin moverse, así que
    // ni de día ni de noche hay bifurcación.
    expect(rebuilt.day.forks).toEqual([]);
    expect(rebuilt.night.forks).toEqual([]);
    expect(DAY["--tg-city"]).toBe(V01_DAY["--tg-city"]);
    const c1 = CRITERIA.find((c) => c.id === "C1 pasto/ciudad")!;
    expect(c1.value(DAY)).toBeGreaterThanOrEqual(1.3);
    expect(c1.value(DAY)).toBeLessThan(1.5);
    // Solo la teja (+8) y la pizarra (+24) se movieron: 2 tonos, 32 puntos
    expect(rebuilt.day.score).toEqual({ moved: 2, nearEdge: 0, points: 32 });
    // Camino y muro de casa siguen siendo los de 0.1
    expect(DAY["--tg-road"]).toBe(V01_DAY["--tg-road"]);
    expect(DAY["--tg-building"]).toBe(V01_DAY["--tg-building"]);
    // y ningún tono rehecho queda pegado al blanco o al negro, de día ni de noche
    expect(nearEdge(DAY)).toBe(0);
    expect(nearEdge(NIGHT)).toBe(0);
  });

  it("la regla de los dos sentidos, rehecha con los umbrales de color-2 (1,5 de día): gana la paleta que mueve menos tonos de 0.1", () => {
    // Hoy ningún tono se bifurca, así que la regla se prueba con la cuenta de
    // color-2, que sí lo hacía. Esa cuenta se rehace entera aquí y tiene que
    // dar la paleta que hubo antes de ajustes-color (los «antes» de la
    // bitácora): solo cambia la ciudad y, con ella, la tierra.
    //
    // La regla, en orden: 1.º menos tonos movidos, 2.º menos tonos a menos de
    // 2 puntos del blanco o del negro (el código los cuenta: la decisión decía
    // «ninguno», un sí o no, y con uno contra dos gana el de uno; ver la
    // bitácora, «junta-paisaje»), 3.º menos puntos en total.
    //
    //   ciudad ──┬──  +7 ──▶ mueve 5 tonos ─┐
    //            └── −27 ──▶ mueve 3 tonos ─┴─▶ gana −27
    //
    // En el camino que gana, solo la ciudad tuvo que elegir sentido. En la rama
    // que aclara la ciudad también eligen el camino y el muro de casa (+10 o
    // −51, y −31), pero `forks` guarda solo las del camino ganador.
    const old = rebuildPalette(MIN_COLOR_2);
    const changed = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter((k) => a[k] !== b[k]);
    expect(changed(old.day.palette, DAY)).toEqual(["--tg-city", "--tg-city-deep"]);
    expect(changed(old.night.palette, NIGHT)).toEqual(["--tg-city", "--tg-city-deep"]);
    expect([old.day.palette["--tg-city"], old.day.palette["--tg-city-deep"]]).toEqual(["#ae812f", "#9e752b"]);
    expect([old.night.palette["--tg-city"], old.night.palette["--tg-city-deep"]]).toEqual(["#826023", "#72541f"]);
    expect(old.day.steps["--tg-city"]).toBe(-27);

    expect(old.day.forks.map((f) => f.tone)).toEqual(["--tg-city"]);
    const [city] = old.day.forks;
    expect(city.options.map((o) => o.k).sort((a, b) => a - b)).toEqual([-27, 7]);
    expect(city.chosen).toBe(-27);
    const lighter = city.options.find((o) => o.k === 7)!.score;
    const darker = city.options.find((o) => o.k === -27)!.score;
    expect(darker).toEqual({ moved: 3, nearEdge: 0, points: 59 });
    // El puntaje entero de la rama que aclara (CT-3 de la revisión de color-2): dentro de ella el camino y
    // el muro también eligen sentido, y el 2.º criterio los manda a −51 y −31 antes que dejarlos pegados
    // al blanco. Fijarlo aquí hace que la cuenta completa note un cambio de orden entre el 2.º y el 3.º
    // criterio, o el 3.º puesto primero: con los puntos antes que el borde, el camino iría a +10 y este
    // puntaje cambiaría. Lo que no se nota aquí es cambiar el 1.º por el 2.º: en esta paleta las ramas
    // nunca difieren en el borde donde difieren en tonos movidos (eso lo cuida tools/color.test.ts)
    expect(lighter).toEqual({ moved: 5, nearEdge: 0, points: 125 });
    expect(compareScores(darker, lighter)).toBeLessThan(0);
    expect(old.day.score).toEqual(darker);
    // Los dos sentidos cumplían de verdad con 1,5, y el paso de antes en cada uno no
    const c1 = criteriaFor(MIN_COLOR_2).find((c) => c.id === "C1 pasto/ciudad")!;
    expect(c1.min.day).toBe(1.5);
    const withCity = (k: number) => ({ ...DAY, "--tg-city": shiftLightness(V01_DAY["--tg-city"], k) });
    expect(c1.value(withCity(7))).toBeGreaterThanOrEqual(1.5);
    expect(c1.value(withCity(6))).toBeLessThan(1.5);
    expect(c1.value(withCity(-27))).toBeGreaterThanOrEqual(1.5);
    expect(c1.value(withCity(-26))).toBeLessThan(1.5);
    expect(old.night.forks).toEqual([]);
  });
});

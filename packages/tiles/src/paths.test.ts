import { describe, expect, it } from "vitest";
import { flatten, inside, outline, shiftPath, steps, trace, turnedPathsCached, turnPath, TURNED_MAX } from "./paths";
import { BASE_TILES, CITY_PATH, ROADS, TURNS, type Turn } from "./tiles";

describe("trazos: leer, girar, correr y recorrer", () => {
  it("leer un trazo y volver a escribirlo no cambia por dónde pasa", () => {
    const all = [...Object.values(ROADS), ...BASE_TILES.flatMap((t) => (t.cities ?? []).map(CITY_PATH))];
    for (const d of all) {
      const again = trace(steps(d));
      expect(flatten(again), d).toEqual(flatten(d));
      // y lo deja corto: sin espacios de sobra
      expect(again.length, d).toBeLessThanOrEqual(d.length);
    }
  });

  it("cuatro cuartos de vuelta dejan el trazo donde estaba", () => {
    for (const d of Object.values(ROADS)) {
      expect(turnPath(d, 0)).toBe(trace(steps(d)));
      expect(turnPath(turnPath(turnPath(turnPath(d, 90), 90), 90), 90)).toBe(turnPath(d, 0));
      expect(turnPath(turnPath(d, 180), 180)).toBe(turnPath(d, 0));
      expect(turnPath(turnPath(d, 90), 180)).toBe(turnPath(d, 270));
    }
  });

  it("un cuarto de vuelta horario lleva el norte al este", () => {
    expect(turnPath("M50 0L50 50", 90)).toBe("M100 50H50");
    expect(turnPath("M0 0H100Q50 64 0 0Z", 90)).toBe("M100 0V100Q36 50 100 0Z");
    for (const turn of TURNS) expect(turnPath("M0 0H100V100H0Z", turn)).toMatch(/^M\d+ \d+[HV]\d+[HV]\d+[HV]\d+Z$/);
  });

  it("correr un trazo mueve todos sus puntos, también los de control", () => {
    expect(shiftPath("M0 0Q50 64 100 0", 0, 3.2)).toBe("M0 3.2Q50 67.2 100 3.2");
    expect(shiftPath("M10 10H30V20Z", -1, 2)).toBe("M9 12H29V22Z");
  });

  it("un contorno recorre el camino hacia adelante o hacia atrás, según dónde esté el lápiz", () => {
    const road = ROADS.WE; // de (0, 50) a (100, 50)
    const above = outline([0, 0], [100, 0], [100, 50], road);
    const below = outline([0, 50], road, [100, 100], [0, 100]);
    // Las dos mitades comparten la costura y entre las dos cubren la loseta, sin montarse
    for (let x = 2.5; x < 100; x += 5)
      for (let y = 2.5; y < 100; y += 5) {
        const hits = [above, below].filter((d) => inside([x, y], flatten(d))).length;
        expect(hits, `${x}, ${y}`).toBe(1);
      }
    expect(inside([36, 50], flatten(above))).toBe(true); // el camino baja ahí: sobre él sigue el campo de arriba
    expect(inside([36, 66], flatten(below))).toBe(true);
  });

  it("un contorno avisa si el camino no pasa por donde está el lápiz", () => {
    expect(() => outline([0, 0], ROADS.WE)).toThrow();
    expect(() => outline(ROADS.WE)).toThrow();
  });

  it("con una orden que no sabe leer falla, en vez de saltársela y devolver otro trazo", () => {
    // S y T (curvas encadenadas), un arco, y cualquier orden relativa (en minúscula)
    for (const d of ["M0 0S10 10 20 20", "M0 0T20 20", "M0 0A5 5 0 0 1 10 10", "M0 0c10 0 20 5 30 10", "M0 0l10 10", "M0 0h10", "m0 0L10 10", "M0 0L10 10z"]) {
      expect(() => steps(d), d).toThrow(/no sabe leer la orden/);
      expect(() => flatten(d), d).toThrow(/no sabe leer la orden/);
      expect(() => turnPath(d, 90), d).toThrow(/no sabe leer la orden/);
    }
    // El mensaje dice cuál fue y en qué trazo
    expect(() => steps("M0 0S10 10 20 20")).toThrow('la orden "S" de este trazo: M0 0S10 10 20 20');
  });

  it("un número suelto, sin una orden que lo reciba, también es un error", () => {
    for (const d of ["5 5M0 0L10 10", "M0 0L10 10Z7 7"]) {
      expect(() => steps(d), d).toThrow(/sin una orden que lo reciba/);
      expect(() => flatten(d), d).toThrow(/sin una orden que lo reciba/);
    }
    // Un trazo vacío no es un error: no tiene nada
    expect(steps("")).toEqual([]);
    expect(flatten("")).toEqual([]);
  });

  it("si a una orden le falta un número falla, en vez de dejar un NaN y comerse la orden que sigue", () => {
    //   "M0 50 10L100 50"   ese 10 quedó sin pareja: antes se leía la L como número
    //   "M0 50L100"         a la L le falta su y
    //   "M0 50C1 2 3 4 5Z"  a la curva le falta un número y viene la Z
    for (const d of ["M0 50 10L100 50", "M0 50L100", "M0 50C1 2 3 4 5Z", "M0 50Q1 2 3", "M0 50H", "M0 50V", "M0", "M"]) {
      expect(() => steps(d), d).toThrow(/esperaba un número/);
      expect(() => flatten(d), d).toThrow(/esperaba un número/);
      expect(() => turnPath(d, 90), d).toThrow(/esperaba un número/);
    }
    // El mensaje dice qué encontró y en qué trazo
    expect(() => steps("M0 50 10L100 50")).toThrow('encontró la orden "L" en este trazo: M0 50 10L100 50');
    expect(() => flatten("M0 50L100")).toThrow("encontró el final en este trazo: M0 50L100");
  });

  it("un número que no cabe (1e400 es infinito) tampoco pasa: dejaría un punto fuera de todo lugar", () => {
    //   Al aceptar exponentes se abría esta puerta: el número se lee bien,
    //   pero JavaScript lo guarda como Infinity y el dibujo queda roto callado.
    for (const d of ["M0 0L1e400 0", "M0 0L0 -1e400", "M1e999 0", "M0 0C1 2 3 4 5 9e999", "M0 0H1e400", "M0 0V-1e400"]) {
      expect(() => steps(d), d).toThrow(/esperaba un número/);
      expect(() => flatten(d), d).toThrow(/esperaba un número/);
      expect(() => turnPath(d, 90), d).toThrow(/esperaba un número/);
    }
    expect(() => steps("M0 0L1e400 0")).toThrow('encontró "1e400", que no cabe en un número en este trazo: M0 0L1e400 0');
    // Un número grande que sí cabe no es un error de lectura
    expect(flatten("M0 0L1e300 0")).toEqual([[0, 0], [1e300, 0]]);
  });

  it("lee los números como los escribe SVG: con signo, con punto suelto y con exponente", () => {
    expect(flatten("M+10 .5L1e2 5e-1")).toEqual([[10, 0.5], [100, 0.5]]);
    expect(flatten("M1.5.5L-2-3")).toEqual([[1.5, 0.5], [-2, -3]]);
    expect(steps("M0,0 L 1E1 , 5.")).toEqual([{ cmd: "M", pts: [[0, 0]] }, { cmd: "L", pts: [[10, 5]] }]);
    expect(turnPath("M+0 5e1L1e2 50", 90)).toBe(turnPath("M0 50L100 50", 90));
    // Lo que no es ni orden ni número sigue siendo un error: no hay letras permitidas a medias
    for (const d of ["M0 0L1e 5", "M0 0L+ 5", "M0 0L--5 5", "M0 0L5 5#", "M0 0L5 5 x"]) {
      expect(() => steps(d), d).toThrow(/no sabe leer/);
      expect(() => flatten(d), d).toThrow(/no sabe leer/);
      expect(() => turnPath(d, 90), d).toThrow(/no sabe leer/);
    }
    expect(() => steps("M0 0L+ 5")).toThrow('no sabe leer "+" de este trazo');
  });

  it("girar con un giro que viene como texto guarda el trazo girado, no uno sin girar bajo el mismo nombre", () => {
    const d = "M7 11L93 37";
    // Primero como texto, después como número: los dos tienen que dar el trazo girado
    expect(turnPath(d, "90" as unknown as Turn)).toBe("M89 7L63 93");
    expect(turnPath(d, 90)).toBe("M89 7L63 93");
    expect(turnPath(d, 450 as Turn)).toBe("M89 7L63 93");
    expect(turnPath(d, -90 as Turn)).toBe(turnPath(d, 270));
  });
});

describe("la tabla de trazos girados tiene tope", () => {
  it("mil trazos inventados (los de una loseta armada a mano) no la hacen crecer más allá de TURNED_MAX", () => {
    //   El trazo viene del objeto loseta, y quien usa el paquete puede armar
    //   las suyas: cada trazo nuevo deja una entrada. Al llegar al tope se
    //   bota la más antigua.
    for (let i = 0; i < TURNED_MAX + 1000; i++) turnPath(`M${i % 100} 0L50 ${i % 97}H${i}`, 90);
    expect(turnedPathsCached()).toBe(TURNED_MAX);
    // El tope deja de sobra para todo el catálogo (unos 230 trazos).
    expect(TURNED_MAX).toBeGreaterThanOrEqual(1000);
  });

  it("un trazo que se botó se vuelve a girar igual: el tope no cambia ningún resultado", () => {
    const all = [...Object.values(ROADS), ...BASE_TILES.flatMap((t) => (t.cities ?? []).map(CITY_PATH))];
    const first = all.flatMap((d) => TURNS.map((turn) => turnPath(d, turn)));
    // Se llena la tabla con trazos inventados, así los del catálogo se botan
    for (let i = 0; i < TURNED_MAX * 2; i++) turnPath(`M0 ${i}H1`, 180);
    expect(all.flatMap((d) => TURNS.map((turn) => turnPath(d, turn)))).toEqual(first);
    expect(turnedPathsCached()).toBeLessThanOrEqual(TURNED_MAX);
  });
});

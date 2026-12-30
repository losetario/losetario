import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fieldPath } from "./fields";
import { turnPath } from "./paths";
import { BASE_TILES, layoutOf, tileById, TURNS, type BaseTile, type Turn } from "./tiles";
import { detailFor, MICRO_BELOW_PX, MINI_BELOW_PX, TileArt, tileDrawing, TileSvg, type FieldTint, type TileDetail } from "./TileArt";
import { fieldLabels, tileUid, tintPathOf, tintPathsCachedFor, usableTints } from "./tints";

const render = (t: BaseTile, turn: Turn, uid = "u", detail: TileDetail = "full", tints?: readonly FieldTint[]) =>
  renderToStaticMarkup(createElement("svg", null, createElement(TileArt, { t, turn, uid, detail, tints })));
const DETAILS = ["full", "mini", "micro"] as const;
const every = BASE_TILES.flatMap((t) => TURNS.flatMap((turn) => DETAILS.map((detail) => ({ t, turn, detail, name: `${t.id} ${turn}° ${detail}` }))));
const labelsOf = (t: BaseTile) => [...new Set(layoutOf(t.id, 0).flat().filter((cell) => cell[0] === "F"))];
const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
const refs = (svg: string) => [...svg.matchAll(/url\(#([^)]*)\)/g)].map(([, id]) => id);
/** El rect del tinte tal como lo busca un consumidor que lee el SVG como texto, con su relleno y su clip. */
const tintRect = (uid: string, label: string, fill: string) => `<rect x="0" y="0" width="100" height="100" fill="${fill}" clip-path="url(#bt-${uid}-${label})"`;

describe("cache del dibujo", () => {
  it("devuelve el mismo dibujo guardado en la segunda llamada", () => {
    for (const { t, turn, detail } of every) expect(tileDrawing(t, turn, detail)).toBe(tileDrawing(t, turn, detail));
  });

  it("lo guardado es igual a calcularlo de nuevo (una loseta copiada no tiene nada guardado)", () => {
    for (const { t, turn, detail, name } of every) {
      const fresh = { ...t };
      expect(tileDrawing(fresh, turn, detail), name).not.toBe(tileDrawing(t, turn, detail));
      expect(tileDrawing(fresh, turn, detail), name).toEqual(tileDrawing(t, turn, detail));
      expect(render(fresh, turn, "u", detail), name).toBe(render(t, turn, "u", detail));
    }
  });

  it("separa por giro y por detalle", () => {
    const t = tileById("D");
    expect(tileDrawing(t, 0, "full")).not.toEqual(tileDrawing(t, 90, "full"));
    expect(tileDrawing(t, 0, "full")).not.toEqual(tileDrawing(t, 0, "mini"));
    expect(tileDrawing(t, 0, "mini")).not.toEqual(tileDrawing(t, 0, "micro"));
    expect(tileDrawing(t, 0, "micro")).not.toEqual(tileDrawing(t, 90, "micro"));
  });

  it("dos renders seguidos dan el mismo SVG, y con otro uid solo cambian los ids", () => {
    for (const { t, turn, detail, name } of every) {
      const tints = labelsOf(t).map((label) => ({ label, fill: "#abc" }));
      const first = render(t, turn, "uno", detail, tints);
      expect(render(t, turn, "uno", detail, tints), name).toBe(first);
      expect(render(t, turn, "otro", detail, tints).replaceAll("bt-otro", "bt-uno"), name).toBe(first);
    }
  });

  it("una loseta propia con la misma letra tiene su propio dibujo", () => {
    const real = tileById("U");
    const own: BaseTile = { ...real, roads: ["M0 50L100 50"] };
    const straight = turnPath("M0 50L100 50", 0);
    expect(render(real, 0)).not.toContain(`d="${straight}"`);
    expect(render(own, 0)).toContain(`d="${straight}"`);
    // y la de la caja no se contagió
    expect(render(real, 0)).not.toContain(`d="${straight}"`);
  });

  it("el contorno de un campo se guarda por (loseta, giro, etiqueta) y es el de fields.ts girado", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const label of labelsOf(t)) {
          const path = tintPathOf(t, turn, label);
          expect(path, `${t.id} ${turn} ${label}`).toBe(turnPath(fieldPath(t.id, label), turn));
          expect(tintPathOf(t, turn, label)).toBe(path);
        }
  });

  it("la tabla de contornos no crece con etiquetas inventadas: guarda a lo más 4 giros × los campos de la loseta", () => {
    //   tintPathOf(t, giro, "F2")      → se calcula y se guarda (es un campo)
    //   tintPathOf(t, giro, "zz-123")  → null, sin anotar nada
    // Una loseta propia (otro objeto), para partir con su tabla vacía.
    for (const real of BASE_TILES) {
      const t: BaseTile = { ...real };
      const fields = fieldLabels(t).size;
      for (let i = 0; i < 1000; i++) expect(tintPathOf(t, i % 4 === 0 ? 0 : 90, `zz-${i}`)).toBeNull();
      for (const label of ["F9", "C1", "R1", "M1", "X0", "", "toString", "__proto__", "constructor"]) for (const turn of TURNS) expect(tintPathOf(t, turn, label)).toBeNull();
      expect(tintPathsCachedFor(t), real.id).toBe(0);
      // Los de verdad sí se guardan, y el tope es justo 4 × sus campos, por muchos giros raros que lleguen
      for (const label of labelsOf(t)) for (const turn of [0, 90, 180, 270, -90, 450, "90", 720, 1e9, Number.NaN]) tintPathOf(t, turn as Turn, label);
      expect(tintPathsCachedFor(t), real.id).toBe(4 * fields);
      for (let i = 0; i < 1000; i++) tintPathOf(t, 180, `F${i}`);
      expect(tintPathsCachedFor(t), real.id).toBe(4 * fields);
    }
  });

  it("con el tope, tintPathOf responde lo mismo que antes para cualquier entrada", async () => {
    // Lo esperado no sale de fieldLabels, fieldPath ni turnPath (las mismas
    // piezas que usa tintPathOf ahora): es una huella congelada, calculada
    // una sola vez con el tintPathOf de antes del tope (la etiqueta `tiles-v0.2.1`)
    // sobre exactamente estas entradas. Si cambia el contorno, la regla de
    // qué es campo o el orden de las revisiones, la huella deja de calzar.
    //
    // El 2026-12-29 cambió el contorno a propósito (dibujo 0.4, etapa
    // murallas-y-caminos: murallas y caminos nuevos, y los campos los siguen).
    // La huella se volvió a sacar con el mismo tintPathOf sobre las mismas
    // entradas: 2f2c9360… → 74b8d01e…. Las cuentas (27 600, 1978, 0) no cambiaron.
    // En la vuelta de arreglos de ese día cambiaron otra vez el codo, el ramal y la
    // muralla de esquina: 74b8d01e… → 02e26ade…, mismas cuentas.
    // En la etapa caminos-y-esquina cambiaron el recto (una S que sale derecha) y el
    // codo (dos, uno por grilla), y los campos los siguen: 02e26ade… → e0c7a510…,
    // mismas cuentas.
    // En la etapa piezas el ramal quedó derecho (con la iglesia nueva ya no hace
    // falta su ondulación) y los campos de la A, la L, la S, la T, la W y la X lo
    // siguen: e0c7a510… → eb86827e…, mismas cuentas.
    // En la etapa «a pedido del dueño» el codo cerrado pasó a ser un cuarto de círculo
    // y el recto se hizo más sinuoso (vaivén 8,9), y los campos de la D, la J, la K, la
    // U y la V los siguen: eb86827e… → 56ee7065…, mismas cuentas. La iglesia y el
    // caserío no entran en esta huella (los contornos de campo no los miran).
    // En la etapa «ramales con el vaivén afuera» el ramal de la L, la W y la X pasó a ser la S del
    // recto a escala 0,3 y derecho hasta el centro (docs/bitacora-0.4.md, «etapa extra: ramales»), y los campos de
    // esas tres losetas lo siguen: 56ee7065… → dd229cf3…, mismas cuentas (la A, la S y la T siguen
    // con su camino derecho).
    // En la etapa «caminos del 0.3» (docs/bitacora-0.4.md, «caminos del 0.3») la L, la W, la X, la V, la J
    // y la K volvieron a sus trazos de 0.3 (repuestos tal cual por decisión del dueño; 0.2 los ajustó
    // midiendo el arte del juego original), y sus campos los siguen: dd229cf3… → c9a4318d…, mismas
    // cuentas.
    //
    //   26 losetas × 23 giros × 24 etiquetas, dos veces:
    //     las 24 de la caja + 2 armadas a mano  (objetos de la lista)
    //     las mismas, copiadas                  (objetos nuevos, tabla vacía)
    //   una línea por entrada:  "D|-90|F3|<contorno o null>"
    const turns: unknown[] = [0, 90, 180, 270, -0, -90, -180, 360, 450, 720, 88, 45, 1e9, -1e9, Number.NaN, Infinity, "90", "270", "abc", "", null, undefined, {}];
    const labels = ["F0", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "C1", "R1", "M1", "X0", "", "f2", " F2", "F2 ", "F", "toString", "__proto__", "constructor", "zz-1"];
    const handMade = (): BaseTile[] => [...BASE_TILES.map((t) => ({ ...t })), { ...tileById("U"), roads: ["M0 50L100 50"] }, { ...tileById("D"), shield: undefined }];
    const lines: string[] = [];
    for (const tiles of [BASE_TILES, handMade()])
      for (const t of tiles)
        for (const turn of turns)
          for (const label of labels) {
            let out: string;
            try {
              out = String(tintPathOf(t, turn as Turn, label));
            } catch (e) {
              out = `throw ${String(e)}`;
            }
            lines.push(`${t.id}|${String(turn)}|${label}|${out}`);
          }
    // Las cuentas de la huella de antes: 27 600 entradas, 1978 con contorno, ninguna lanza.
    expect(lines).toHaveLength(27_600);
    expect(lines.filter((line) => !line.endsWith("|null"))).toHaveLength(1978);
    expect(lines.filter((line) => line.includes("|throw "))).toHaveLength(0);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(lines.join("\n"))));
    const hex = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    expect(hex).toBe("c9a4318d20943c0274ca5acaa8655446baa7b841ebc7632462417c5b94a6fa9e");
  });
});

describe("tints", () => {
  it("las etiquetas válidas son las F de la grilla, iguales en los cuatro giros", () => {
    for (const t of BASE_TILES) {
      expect([...fieldLabels(t)].sort()).toEqual(labelsOf(t).sort());
      for (const turn of TURNS) expect(new Set(layoutOf(t.id, turn).flat().filter((cell) => cell[0] === "F"))).toEqual(fieldLabels(t));
    }
    expect(fieldLabels(tileById("C")).size).toBe(0);
  });

  it("un campo que la loseta no tiene se ignora sin romper, en losetas de uno y de varios campos", () => {
    for (const { t, turn, detail, name } of every) {
      const plain = render(t, turn, "u", detail);
      for (const label of ["F9", "C1", "R1", "", "zz"]) {
        if (fieldLabels(t).has(label)) continue;
        const svg = render(t, turn, "u", detail, [{ label, fill: "#f00" }]);
        expect(svg, `${name} ${label}`).toBe(plain);
        expect(tintPathOf(t, turn, label)).toBeNull();
      }
    }
  });

  it("el inválido se salta y los demás se pintan igual", () => {
    const t = tileById("D");
    const good = render(t, 90, "u", "full", [{ label: "F3", fill: "#111" }]);
    expect(render(t, 90, "u", "full", [{ label: "F9", fill: "#f00" }, { label: "F3", fill: "#111" }])).toBe(good);
  });

  it("con dos tints de la misma etiqueta gana el primero: un id y un rect", () => {
    const t = tileById("L");
    const svg = render(t, 180, "u", "full", [{ label: "F5", fill: "#111" }, { label: "F6", fill: "#222" }, { label: "F5", fill: "#333", play: true }]);
    expect(ids(svg).filter((id) => id === "bt-u-F5")).toHaveLength(1);
    expect(svg).toContain(`${tintRect("u", "F5", "#111")}></rect>`);
    expect(svg).not.toContain("#333");
    expect(svg).not.toContain("data-play");
    expect(svg).toContain(tintRect("u", "F6", "#222"));
  });

  it("usableTints devuelve la misma lista si no hay nada que descartar", () => {
    const t = tileById("X");
    const tints = [{ label: "F5", fill: "#1" }, { label: "F8", fill: "#2" }];
    expect(usableTints(t, tints)).toBe(tints);
    expect(usableTints(t, [])).toEqual([]);
    expect(usableTints(t, [...tints, { label: "F5", fill: "#3" }, { label: "Q", fill: "#4" }])).toEqual(tints);
  });

  it("el rect del tinte sale tal cual lo busca quien lee el SVG como texto, con su clipPath, en los tres detalles", () => {
    // La expresión de ese consumidor, tal cual: no la cambies aquí sin cambiarla allá.
    const READER = /<rect x="0" y="0" width="100" height="100" fill="([^"]+)" clip-path="url\(#bt-([^"]+)-(F\d+)\)"( data-play="1")?/g;
    for (const { t, turn, detail, name } of every) {
      const labels = labelsOf(t);
      if (!labels.length) continue;
      const tints = labels.map((label, index) => ({ label, fill: `#00${index}`, play: index === 0 }));
      const svg = render(t, turn, "mesa-1", detail, tints);
      const found = [...svg.matchAll(READER)].map(([, fill, uid, label, play]) => ({ fill, uid, label, play: Boolean(play) }));
      expect(found, name).toEqual(tints.map(({ label, fill, play }) => ({ fill, uid: "mesa-1", label, play })));
      for (const label of labels) expect(svg, `${name} ${label}`).toContain(`<clipPath id="bt-mesa-1-${label}"><path d="${tintPathOf(t, turn, label)}"></path></clipPath>`);
    }
  });
});

describe("giros que no son 0, 90, 180 ni 270", () => {
  // De afuera llega cualquier cosa: una resta deja -90, una suma deja 450 y
  // una URL trae "90" como texto. Todo eso es un giro válido, y el mismo.
  const ODD: readonly (readonly [unknown, Turn])[] = [[-90, 270], [360, 0], [450, 90], [-180, 180], ["90", 90], ["270", 270], [89.7, 90], [Number.NaN, 0], [undefined, 0]];
  const odd = (value: unknown) => value as Turn;

  it("dibujan la loseta entera en el giro equivalente (antes salía mitad girada o fallaba)", () => {
    for (const t of BASE_TILES)
      for (const [value, turn] of ODD)
        for (const detail of DETAILS) {
          const tints = labelsOf(t).map((label) => ({ label, fill: "#abc" }));
          expect(render(t, odd(value), "u", detail, tints), `${t.id} ${String(value)} ${detail}`).toBe(render(t, turn, "u", detail, tints));
        }
  });

  it("no ensucian lo guardado: dibujar primero con \"90\" y después con 90 da el mismo dibujo, el bueno", () => {
    for (const id of ["S", "T", "W", "X", "L", "D"] as const) {
      const real = tileById(id);
      const fresh = { ...real }; // una loseta sin nada guardado
      const viaText = render(fresh, odd("90"));
      expect(viaText, id).toBe(render(real, 90));
      expect(render(fresh, 90), id).toBe(viaText);
      // Un solo dibujo guardado para los dos, no uno por cada forma de escribir el giro
      expect(tileDrawing(fresh, odd("90"), "full"), id).toBe(tileDrawing(fresh, 90, "full"));
      expect(tileDrawing(fresh, odd(450), "mini"), id).toBe(tileDrawing(fresh, 90, "mini"));
      expect(tileDrawing(fresh, odd("90"), "micro"), id).toBe(tileDrawing(fresh, 90, "micro"));
      expect(tileDrawing(fresh, odd(-270), "full"), id).toBe(tileDrawing(fresh, 90, "full"));
    }
  });

  it("un detalle que no existe es el completo, y tampoco ensucia lo guardado", () => {
    const t = { ...tileById("E") };
    expect(tileDrawing(t, 0, "grande" as TileDetail)).toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, undefined as unknown as TileDetail)).toBe(tileDrawing(t, 0, "full"));
    // Se escribe en minúscula y entero: "MICRO" o "micro " no son un detalle
    expect(tileDrawing(t, 0, "MICRO" as TileDetail)).toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, "micro " as TileDetail)).toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, "mini")).not.toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, "micro")).not.toBe(tileDrawing(t, 0, "full"));
    expect(tileDrawing(t, 0, "micro")).not.toBe(tileDrawing(t, 0, "mini"));
  });

  it("el contorno de un campo pintado es el del giro equivalente", () => {
    for (const t of BASE_TILES) for (const label of labelsOf(t)) for (const [value, turn] of ODD) expect(tintPathOf(t, odd(value), label), `${t.id} ${label} ${String(value)}`).toBe(tintPathOf(t, turn, label));
  });

  it("TileSvg también: una loseta suelta con un giro raro es la del giro equivalente", () => {
    const t = tileById("W");
    const svg = (turn: Turn) => renderToStaticMarkup(createElement(TileSvg, { t, uid: "s", turn }));
    expect(svg(odd(-90))).toBe(svg(270));
    expect(svg(odd("180"))).toBe(svg(180));
  });
});

describe("uid", () => {
  it("un uid normal queda tal cual: letras, números y guiones", () => {
    for (const uid of ["12", "0", "mesa-7", "t0-3--2", "D-4", "abcXYZ-09"]) expect(tileUid(uid)).toBe(uid);
    // Quien lee el SVG como texto busca `bt-<número>-F<n>`: con uid numérico ese id no cambia
    const d = tileById("D");
    const [label] = labelsOf(d);
    expect(render(d, 0, "12", "full", [{ label, fill: "#abc" }])).toContain(`clip-path="url(#bt-12-${label})"`);
  });

  it("lo que no es letra, número ni guion se escribe como su código, entre guiones bajos", () => {
    expect(tileUid("mesa 7")).toBe("mesa_20_7");
    expect(tileUid("mesa_7")).toBe("mesa_5f_7");
    expect(tileUid(`a("b")`)).toBe("a_28__22_b_22__29_");
    expect(tileUid("ñandú#1")).toBe("_f1_and_fa__23_1");
    // No falla si le llega algo que no es texto
    expect(tileUid(7 as unknown as string)).toBe("7");
    expect(tileUid(undefined as unknown as string)).toBe("undefined");
  });

  it("dos uid distintos nunca quedan iguales (antes \"a b\", \"a_b\" y \"a(b\" daban los tres \"a_b\")", () => {
    const tricky = ["a b", "a_b", "a(b", "a__b", "a_20_b", "a-b", "ab", "x", "x-F3", "x-F3_", "x-F33", "x-F", "x_", "_", "__", "", " ", "-F3", "F3", "ñ", "n"];
    const clean = tricky.map(tileUid);
    expect(new Set(clean).size).toBe(tricky.length);
    for (const uid of clean) expect(uid).toMatch(/^[A-Za-z0-9_-]*$/);
  });

  it("dos losetas en la misma página nunca comparten un id, aunque el uid de una termine como el campo de la otra", () => {
    // Antes: la loseta "x" con su campo F3 pintado usaba el id bt-x-F3, que era
    // también el recorte principal de la loseta "x-F3". Una salía recortada con
    // la forma del campo de la otra.
    for (const t of BASE_TILES) {
      const tints = labelsOf(t).map((label) => ({ label, fill: "#abc" }));
      for (const label of labelsOf(t)) {
        const pair = [render(t, 0, "x", "full", tints), render(t, 0, `x-${label}`, "full", tints), render(t, 0, `x-${label}_`, "full", tints)];
        const all = pair.flatMap(ids);
        expect(new Set(all).size, `${t.id} ${label}`).toBe(all.length);
        // y cada una sigue apuntando a sus propios ids
        for (const svg of pair) for (const ref of refs(svg)) expect(ids(svg), `${t.id} ${label}`).toContain(ref);
      }
    }
  });

  it("con espacios, paréntesis o comillas, todo url(#…) apunta a un id que existe", () => {
    const uid = `mesa 7 ("b") 'x'`;
    for (const { t, turn, detail, name } of every) {
      const tints = labelsOf(t).map((label) => ({ label, fill: "#abc" }));
      const svg = render(t, turn, uid, detail, tints);
      const present = new Set(ids(svg));
      expect(refs(svg).length, name).toBeGreaterThan(0);
      for (const ref of refs(svg)) expect(present.has(ref), `${name}: url(#${ref})`).toBe(true);
      for (const id of present) expect(id, name).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(present.has(`bt-${tileUid(uid)}`), name).toBe(true);
    }
  });
});

describe("TileSvg", () => {
  const t = tileById("D");

  it("con label es una imagen con nombre", () => {
    const svg = renderToStaticMarkup(createElement(TileSvg, { t, uid: "s", label: "Loseta D" }));
    expect(svg).toMatch(/^<svg viewBox="-4 -4 112 112" width="96" height="96" aria-label="Loseta D" role="img" class="tile-glyph">/);
    expect(svg).not.toContain("aria-hidden");
  });

  it("sin label (o vacío) es decorativa: aria-hidden, sin role ni aria-label", () => {
    for (const label of ["", undefined]) {
      const svg = renderToStaticMarkup(createElement(TileSvg, { t, uid: "s", label }));
      expect(svg).toMatch(/^<svg viewBox="-4 -4 112 112" width="96" height="96" aria-hidden="true" class="tile-glyph">/);
      expect(svg).not.toMatch(/role=|aria-label=/);
    }
  });

  it("sin detail elige por tamaño; con detail usa el que le pasan", () => {
    const svg = (size: number, detail?: TileDetail) => renderToStaticMarkup(createElement(TileSvg, { t, uid: "s", label: "D", size, detail }));
    const inner = (size: number, detail: TileDetail) => renderToStaticMarkup(createElement(TileArt, { t, uid: "s", detail }));
    expect(svg(36)).toContain(inner(36, "micro"));
    expect(svg(55)).toContain(inner(55, "micro"));
    expect(svg(56)).toContain(inner(56, "mini"));
    expect(svg(71)).toContain(inner(71, "mini"));
    expect(svg(72)).toContain(inner(72, "full"));
    expect(svg(96)).toContain(inner(96, "full"));
    expect(svg(40, "full")).toContain(inner(40, "full"));
    expect(svg(40, "mini")).toContain(inner(40, "mini"));
    expect(svg(200, "mini")).toContain(inner(200, "mini"));
    expect(svg(200, "micro")).toContain(inner(200, "micro"));
    // Los tres son dibujos distintos: si dos salieran iguales, lo de arriba no probaría nada
    expect(new Set(DETAILS.map((detail) => inner(0, detail))).size).toBe(3);
  });
});

describe("detailFor", () => {
  it.each([
    [0, "micro"],
    [36, "micro"],
    [55, "micro"],
    [55.9, "micro"],
    [56, "mini"],
    [64, "mini"],
    [71, "mini"],
    [71.9, "mini"],
    [72, "full"],
    [96, "full"],
    [1000, "full"],
  ] as const)("%s px → %s", (px: number, wanted: string) => {
    expect(detailFor(px)).toBe(wanted);
  });

  it("los cortes están en 56 y en 72 px", () => {
    expect(MICRO_BELOW_PX).toBe(56);
    expect(MINI_BELOW_PX).toBe(72);
  });

  it("un tamaño que no es un número (todavía no se midió el contenedor) da el completo, que no le falta nada", () => {
    for (const px of [Number.NaN, undefined, "grande"]) expect(detailFor(px as number), String(px)).toBe("full");
    // Y uno negativo, que tampoco es un tamaño, queda en el más liviano
    expect(detailFor(-1)).toBe("micro");
  });

  it("TileArt sigue en full si no le dicen nada", () => {
    const t = tileById("E");
    expect(renderToStaticMarkup(createElement(TileArt, { t, uid: "u" }))).toBe(renderToStaticMarkup(createElement(TileArt, { t, uid: "u", detail: "full" })));
  });
});

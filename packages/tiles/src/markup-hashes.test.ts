import { createElement } from "react";
import { renderToStaticMarkup, version } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SAVED from "../test/markup-hashes.json?raw";
import { fieldPath } from "./fields";
import { cssVariables, DAY, inlineColors, NIGHT } from "./palette";
import { anchorOf, drawnAt, elementAt, labelAt, MEEPLE_SIZE, meepleBox, meepleSpan, poseOf, shapeOf } from "./spots";
import { BASE_TILES, fromLab, LAB_LETTER, layoutOf, rotateEdges, tileById, TURNS, type BaseTile, type Turn } from "./tiles";
import { TileArt, TileSvg, type FieldTint, type TileDetail } from "./TileArt";
import { TileBack, TOWER } from "./TileBack";
import { fieldLabels } from "./tints";

// El marcado de hoy, congelado. Cada loseta, en cada giro y cada detalle, se
// dibuja a texto y se guarda su huella (SHA-256). Si cambia un solo byte del
// SVG, o un dato que la API entrega sobre una loseta, la huella cambia y esta
// prueba falla.
//
//   TileArt / TileSvg / TileBack ──► renderToStaticMarkup ──► SHA-256 ─┐
//   layoutOf, anchorOf, labelAt, meepleBox, fromLab… ──► JSON ──► SHA-256 ─┤
//   DAY, NIGHT, cssVariables, inlineColors ──► texto ──► SHA-256 ─┤
//                                                              ▼
//                                        test/markup-hashes.json  (¿igual?)
//
// Por qué: quien usa el paquete guarda cuadros ya dibujados y hay quien lee el
// SVG como texto. Ordenar el código, cerrar exports o mover archivos no puede
// mover el dibujo. Esta prueba es la que lo asegura.
//
// Cómo se regenera, solo cuando el dibujo cambia a propósito (ancla movida,
// trazo nuevo: es una versión menor y el CHANGELOG lo dice):
//
//   cd packages/tiles && npx vitest run src/markup-hashes.test.ts -u
//
// Fuera de eso NO se regenera: si falla, lo que se rompió es el cambio, no el
// archivo guardado. El rediseño 0.4 sí lo regenera, a propósito y etapa por
// etapa; qué huellas cambiaron en cada una queda en docs/bitacora-0.4.md.
//
// La versión de react-dom va guardada al lado: otro react-dom puede escribir
// el mismo dibujo con otros bytes (orden de atributos, cómo cierra etiquetas).
// Si cambió, la prueba lo dice antes de mostrar cientos de huellas distintas.

const DETAILS: readonly TileDetail[] = ["full", "mini", "micro"];
const UID = "1";
const PAINT = "#c0392b";
const FILE = "../test/markup-hashes.json";
const REGENERATE = "cd packages/tiles && npx vitest run src/markup-hashes.test.ts -u";

const encoder = new TextEncoder();
async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const art = (t: BaseTile, props: { turn: (typeof TURNS)[number]; detail: TileDetail; tints?: readonly FieldTint[] }) => renderToStaticMarkup(createElement(TileArt, { t, uid: UID, ...props }));

/** Todos los campos de la loseta pintados; el primero, marcado como el de la jugada. */
const allPainted = (t: BaseTile): FieldTint[] => [...fieldLabels(t)].sort().map((label, index) => (index === 0 ? { label, fill: PAINT, play: true } : { label, fill: PAINT }));

/**
 * Los puntos donde se le pregunta a la loseta qué hay: cada 3 unidades de 0 a
 * 99, más el borde de 100. El paso de 3 cae cerca de los bordes de la grilla
 * 5×5 (39 queda a 1 del 40) y dentro y alrededor de la plaza del cruce
 * (cuadrada desde la etapa «ultima»), que es donde un corrimiento chico de una
 * cuenta se nota.
 */
const PROBES = [...Array.from({ length: 34 }, (_, i) => i * 3), 100];

/** Qué responde la loseta girada en cada punto de PROBES: la grilla, el elemento dibujado y la clase del suelo. */
function probesOf(t: BaseTile, turn: Turn) {
  const ask = (answer: (x: number, y: number) => string | null) => PROBES.map((y) => PROBES.map((x) => answer(x, y) ?? "-").join(",")).join("/");
  return { labelAt: ask((x, y) => labelAt(t.id, turn, x, y)), elementAt: ask((x, y) => elementAt(t.id, turn, x, y)), drawnAt: ask((x, y) => drawnAt(t.id, turn, x, y)) };
}

/** Lo que la API responde sobre una loseta, en un solo texto. Las etiquetas salen de su grilla sin girar. */
function dataOf(t: BaseTile): string {
  const labels = [...new Set(layoutOf(t.id, 0).flat())].sort();
  const lab = LAB_LETTER.indexOf(t.id) + 1;
  return JSON.stringify({
    // Solo lo que es API de la loseta: la geometría (cities, shield, roads…) puede cambiar de forma
    tile: { count: t.count, monastery: Boolean(t.monastery), shield: Boolean(t.shield) },
    turns: TURNS.map((turn) => ({
      turn,
      layout: layoutOf(t.id, turn),
      edges: rotateEdges(t.edges, turn),
      anchors: labels.map((label) => [label, anchorOf(t.id, turn, label)]),
      meeples: labels.map((label) => {
        const anchor = anchorOf(t.id, turn, label);
        return [label, anchor && [1, 1.25].map((scale) => meepleBox(anchor, poseOf(label), scale))];
      }),
      probes: probesOf(t, turn),
    })),
    labels: labels.map((label) => ({ label, shape: shapeOf(t.id, label), field: label[0] === "F" ? fieldPath(t.id, label) : null, pose: poseOf(label) })),
    lab: { type: lab, rotations: [0, 1, 2, 3].map((rotation) => fromLab(lab, rotation)) },
  });
}

/** Todos los tamaños de figura, de pie y acostada: la proporción 76:96 es contrato. */
const spans = () => JSON.stringify({ size: MEEPLE_SIZE, spans: Array.from({ length: MEEPLE_SIZE.max - MEEPLE_SIZE.min + 1 }, (_, i) => MEEPLE_SIZE.min + i).flatMap((size) => [meepleSpan(size, "standing"), meepleSpan(size, "lying")]) });

/** Tamaños donde cambia el detalle que se elige solo (56 y 72) y a cada lado. */
const AUTO_SIZES = [36, 55, 56, 71, 72, 96] as const;

type Entry = readonly [key: string, text: string];

const blocks = {
  losetas: (): Entry[] => BASE_TILES.flatMap((t) => TURNS.flatMap((turn) => DETAILS.map((detail): Entry => [`${t.id}/${turn}/${detail}`, art(t, { turn, detail })]))),
  pintadas: (): Entry[] => BASE_TILES.flatMap((t) => TURNS.map((turn): Entry => [`${t.id}/${turn}`, art(t, { turn, detail: "full", tints: allPainted(t) })])),
  sueltas: (): Entry[] => BASE_TILES.map((t): Entry => [t.id, renderToStaticMarkup(createElement(TileSvg, { t, uid: UID, size: 96, label: `Loseta ${t.id}` }))]),
  datos: (): Entry[] => BASE_TILES.map((t): Entry => [t.id, dataOf(t)]),
  // Lo que sale cuando no se pasa giro, detalle, tamaño ni nombre
  "por-defecto": (): Entry[] =>
    BASE_TILES.flatMap((t): Entry[] => [
      [`${t.id}/TileArt`, renderToStaticMarkup(createElement(TileArt, { t, uid: UID }))],
      [`${t.id}/TileSvg`, renderToStaticMarkup(createElement(TileSvg, { t, uid: UID }))],
      ...AUTO_SIZES.map((size): Entry => [`${t.id}/TileSvg/${size}`, renderToStaticMarkup(createElement(TileSvg, { t, uid: UID, size }))]),
    ]),
  reverso: (): Entry[] => [
    ["TOWER", TOWER],
    ["TileBack", renderToStaticMarkup(createElement(TileBack))],
    ...[34, 96].map((size): Entry => [`TileBack/${size}`, renderToStaticMarkup(createElement(TileBack, { size }))]),
  ],
  // Los colores (sus valores son API) y cómo se escriben en una hoja de estilos y dentro del SVG
  paleta: (): Entry[] => {
    const painted = renderToStaticMarkup(createElement("svg", null, createElement(TileArt, { t: tileById("L"), uid: UID, tints: allPainted(tileById("L")) })));
    return [
      ["DAY", JSON.stringify(DAY)],
      ["NIGHT", JSON.stringify(NIGHT)],
      ["cssVariables/DAY", cssVariables(DAY)],
      ["cssVariables/NIGHT", cssVariables(NIGHT)],
      ["inlineColors/DAY", inlineColors(painted)],
      ["inlineColors/NIGHT", inlineColors(painted, NIGHT)],
      ["meepleSpan", spans()],
    ];
  },
};
const COUNTS = { losetas: 288, pintadas: 96, sueltas: 24, datos: 24, "por-defecto": 192, reverso: 4, paleta: 7 } as const;

const saved = JSON.parse(SAVED) as { "react-dom"?: string };
/** Con -u (regenerar a propósito) no se frena: se va a escribir la versión nueva. */
const regenerating = () => expect.getState().snapshotState.snapshotUpdateState === "all";

/** Falla con un mensaje claro si react-dom no es la versión con que se guardaron las huellas. */
function sameReactDom(): void {
  if (saved["react-dom"] === version || regenerating()) return;
  throw new Error(
    [
      `Cambió react-dom: las huellas se guardaron con ${saved["react-dom"]} y ahora está instalada la ${version}.`,
      "Otro react-dom puede escribir el mismo dibujo con otros bytes, así que comparar huellas ahora no dice nada.",
      "1. Primero corre markup-contract.test.ts y mira que siga pasando (etiquetas, orden de atributos, ids, el tope de peso).",
      `2. Si pasa, regenera las huellas a propósito: ${REGENERATE}`,
      "   y revisa en el diff que solo cambiaron las huellas y la versión.",
    ].join("\n"),
  );
}

/** Giros y detalles que llegan raros (de una URL, de una resta) y el giro o detalle que tienen que dibujar. */
const ODD: readonly [turn: unknown, detail: unknown, same: { turn: Turn; detail: TileDetail }][] = [
  ["90", "full", { turn: 90, detail: "full" }],
  [-90, "mini", { turn: 270, detail: "mini" }],
  [450, "micro", { turn: 90, detail: "micro" }],
  ["abc", "full", { turn: 0, detail: "full" }],
  [180, "raro", { turn: 180, detail: "full" }],
];

describe("el marcado de hoy, congelado (test/markup-hashes.json)", () => {
  it("react-dom es la versión con que se guardaron las huellas", () => {
    sameReactDom();
  });

  it("cada bloque trae justo las entradas que debe, sin claves repetidas", () => {
    for (const [name, build] of Object.entries(blocks)) {
      const keys = build().map(([key]) => key);
      expect(keys, name).toHaveLength(COUNTS[name as keyof typeof COUNTS]);
      expect(new Set(keys).size, name).toBe(keys.length);
    }
  });

  it("un giro o un detalle raro dibuja justo lo mismo que su equivalente (así no hace falta guardarlo aparte)", () => {
    for (const t of BASE_TILES)
      for (const [turn, detail, same] of ODD) {
        const odd = renderToStaticMarkup(createElement(TileArt, { t, uid: UID, turn: turn as Turn, detail: detail as TileDetail }));
        expect(odd, `${t.id} ${String(turn)} ${String(detail)}`).toBe(art(t, same));
      }
  });

  it("las huellas del dibujo y de los datos son las guardadas", async () => {
    // Antes del muro de huellas distintas, la razón más probable
    sameReactDom();
    const file: Record<string, unknown> = { "react-dom": version };
    for (const [name, build] of Object.entries(blocks)) {
      const block: Record<string, string> = {};
      for (const [key, text] of build()) block[key] = await sha256(text);
      file[name] = block;
    }
    await expect(`${JSON.stringify(file, null, 2)}\n`).toMatchFileSnapshot(FILE);
  });
});

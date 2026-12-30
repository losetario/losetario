import { createElement, Fragment, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { boardFrame, checkSafe, FIELD_TINT, markup as consumerMarkup, MAX_SVG, readFrame, renamed, TAGS, TILE, tilesOf, TINT, type Placed } from "./markup-consumer.fixture";
import { inlineColors } from "./palette";
import { BASE_TILES, tileById, TURNS, type BaseTile, type Turn } from "./tiles";
import { TileArt, TileSvg, type FieldTint, type TileDetail } from "./TileArt";
import { TileBack } from "./TileBack";
import { fieldLabels } from "./tints";

// El contrato de marcado: lo que TileArt promete sobre la FORMA de su SVG, más
// allá de cómo se ve. Hay quien no dibuja el SVG en un navegador sino que lo
// lee como texto (con expresiones regulares, contando etiquetas), y para ese
// consumidor la forma es la API.
//
// Son las cláusulas del contrato de marcado, numeradas, en el mismo orden:
//
//   TileArt(props) ──► árbol de elementos ──► ¿qué etiquetas emite?                  (1)
//                                        └──► ¿dónde va cada clipPath y su id?        (2)
//   renderToStaticMarkup ──► texto ──► ¿el rect del tinte, atributo por atributo?     (3)
//   TileArt(props) ──► árbol ──► ¿solo etiquetas, Fragment y funciones?               (4)
//   renderToStaticMarkup ──► texto ──► ¿minúsculas y sin class?                       (5)
//   TileSvg ──► ¿el mismo viewBox?                                                    (6)
//   72 losetas en un cuadro ──► ¿pesa menos que el tope del consumidor?               (7)
//                          └──► las copias congeladas del consumidor lo leen entero,
//                               en los tres detalles
//   el renderizador propio del consumidor ──► ¿escribe lo mismo que React?
//
// Si alguna de estas pruebas falla, el cambio rompe a alguien aunque el dibujo
// se vea igual. Cambiar el contrato es una versión mayor.

const DETAILS: readonly TileDetail[] = ["full", "mini", "micro"];
const UID = "7";
const PAINT = "#c0392b";
const h = createElement;

/** Todos los campos pintados; el primero, como el de la jugada. */
const allPainted = (t: BaseTile): FieldTint[] => [...fieldLabels(t)].sort().map((label, index) => ({ label, fill: PAINT, play: index === 0 }));

/** Las 24 losetas, en los 4 giros y los 3 detalles, sin pintar y con todos sus campos pintados. */
const EVERY = BASE_TILES.flatMap((t) =>
  TURNS.flatMap((turn) => DETAILS.flatMap((detail) => [undefined, allPainted(t)].map((tints) => ({ t, turn, detail, tints, name: `${t.id} ${turn}° ${detail}${tints ? " pintada" : ""}` })))),
);

/**
 * El texto de TileArt. Se escribe dentro de un <svg>, como lo usa todo el
 * mundo, y se le quita ese envoltorio: fuera de un <svg>, React avisa por cada
 * clipPath que no conoce esa etiqueta en HTML (el texto sale igual).
 */
const markup = (props: { t: BaseTile; turn: Turn; detail: TileDetail; tints?: readonly FieldTint[] }, uid = UID) =>
  renderToStaticMarkup(h("svg", null, h(TileArt, { ...props, uid }))).slice("<svg>".length, -"</svg>".length);

// ─── El árbol de TileArt, recorrido llamándola como función ──────────────────
//
// Lo usan casi todas las cláusulas, así que va primero. La cláusula 4 es la
// que comprueba que este recorrido sea posible.

type Host = { tag: string; props: Record<string, unknown>; children: Host[] };

/**
 * Llama a TileArt como función (sin React de por medio) y deja el árbol en
 * etiquetas de verdad. Si TileArt usara un hook, esa llamada revienta: fuera
 * de un render no hay de dónde sacar el estado.
 *
 * Lo que puede aparecer en el árbol:
 *
 *   "g", "path"…    una etiqueta             → se guarda y se sigue por sus hijos
 *   Fragment        un grupo sin etiqueta    → se sigue por sus hijos
 *   una función     otro componente          → se llama igual, como función
 *   un objeto       memo, forwardRef, lazy,  → falla: eso ya no es una función
 *                   contexto o proveedor       pura que se pueda leer así
 */
function expand(node: ReactNode, where: string): Host[] {
  if (node === null || node === undefined || typeof node === "boolean" || node === "") return [];
  if (Array.isArray(node)) return node.flatMap((child) => expand(child, where));
  if (typeof node === "string" || typeof node === "number") throw new Error(`${where}: texto suelto dentro del dibujo: ${String(node)}`);
  const element = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  const { type, props } = element;
  if (typeof type === "string") {
    const { children, ...rest } = props;
    return [{ tag: type, props: rest, children: expand(children, where) }];
  }
  if (type === Fragment) return expand(props.children, where);
  if (typeof type === "function") return expand((type as (p: unknown) => ReactNode)(props), where);
  throw new Error(`${where}: un elemento que no es etiqueta, Fragment ni función (memo, forwardRef, contexto, lazy…): ${String((type as { $$typeof?: symbol }).$$typeof?.toString() ?? type)}`);
}

const treeOf = (props: { t: BaseTile; turn: Turn; detail: TileDetail; tints?: readonly FieldTint[] }, where: string, uid = UID) => {
  const roots = expand(TileArt({ ...props, uid }), where);
  expect(roots, where).toHaveLength(1);
  return roots[0];
};
const walk = (node: Host): Host[] => [node, ...node.children.flatMap(walk)];

/** Las etiquetas de apertura del texto: su nombre y sus atributos, en orden. */
const tagsIn = (svg: string) =>
  [...svg.matchAll(/<([a-zA-Z]+)((?:\s+[^\s=>]+="[^"]*")*)\s*\/?>/g)].map(([, tag, attrs]) => ({ tag, attrs: [...attrs.matchAll(/\s([^\s=]+)="([^"]*)"/g)].map(([, name, value]) => [name, value] as const) }));

/** Se calcula una sola vez y recién dentro de una prueba: si TileArt revienta, falla esa prueba con su nombre, no el archivo entero al cargar. */
const once = <T,>(build: () => T) => {
  let value: { done: false } | { done: true; value: T } = { done: false };
  return () => {
    if (!value.done) value = { done: true, value: build() };
    return value.value;
  };
};

// ─── (1) Las etiquetas ───────────────────────────────────────────────────────

/** Las únicas etiquetas que TileArt puede emitir. Es la lista que acepta un consumidor que lee el SVG como texto. */
const ALLOWED = ["g", "defs", "clipPath", "rect", "path", "pattern", "image", "use", "circle", "ellipse", "line", "polygon", "polyline", "metadata"];
/** Las que emite hoy. Usar otra de la lista permitida es una decisión, no un descuido: se agrega aquí a propósito. */
const EMITTED_TODAY = ["clipPath", "g", "path", "rect"];

describe("(1) TileArt emite solo etiquetas de la lista permitida", () => {
  const emitted = once(() => new Set(EVERY.flatMap(({ name, ...props }) => walk(treeOf(props, name)).map(({ tag }) => tag))));

  it("ninguna fuera de la lista", () => {
    expect([...emitted()].filter((tag) => !ALLOWED.includes(tag))).toEqual([]);
  });

  it("hoy emite justo g, clipPath, path y rect (una nueva, aunque esté permitida, se anota aquí a propósito)", () => {
    expect([...emitted()].sort()).toEqual(EMITTED_TODAY);
  });

  it("la lista permitida es la misma que acepta el consumidor", () => {
    expect([...TAGS].sort()).toEqual([...ALLOWED].sort());
  });
});

// ─── (2) Los recortes y sus ids ──────────────────────────────────────────────

describe("(2) los clipPath: bt-<uid> primero, y los de campo bt-<uid>-<etiqueta>", () => {
  it("el clipPath bt-<uid> es el primer hijo del <g> de la loseta", () => {
    for (const { name, ...props } of EVERY) {
      const root = treeOf(props, name);
      expect(root.tag, name).toBe("g");
      expect(root.children[0].tag, name).toBe("clipPath");
      expect(root.children[0].props.id, name).toBe(`bt-${UID}`);
    }
  });

  it("los demás recortes son de campo: bt-<uid>-<etiqueta>, uno por campo pintado y en el orden en que se pintaron", () => {
    for (const { name, t, ...props } of EVERY) {
      const clips = walk(treeOf({ t, ...props }, name)).filter(({ tag }) => tag === "clipPath").map(({ props: { id } }) => id);
      const fields = (props.tints ?? []).map(({ label }) => `bt-${UID}-${label}`);
      expect(clips, name).toEqual([`bt-${UID}`, ...fields]);
    }
  });

  it("un campo pintado dos veces o un campo que la loseta no tiene no agrega recortes: uno por etiqueta, y gana el primero", () => {
    for (const t of BASE_TILES) {
      const labels = [...fieldLabels(t)].sort();
      if (!labels.length) continue;
      const first = labels[0];
      // Ninguna loseta del juego base tiene un F9
      expect(labels, t.id).not.toContain("F9");
      for (const turn of TURNS) {
        const props = { t, turn, detail: "full" as const };
        const good: FieldTint = { label: first, fill: PAINT, play: true };
        // Repetido solo, ajeno solo, y los dos juntos: cada uno entra por otro camino de usableTints
        const cases: [string, FieldTint[]][] = [
          ["repetido", [good, { label: first, fill: "#123456" }]],
          ["ajeno", [good, { label: "F9", fill: "#654321" }]],
          ["repetido y ajeno", [good, { label: first, fill: "#123456" }, { label: "F9", fill: "#654321" }]],
        ];
        for (const [kind, messy] of cases) {
          const where = `${t.id} ${turn}° ${kind}`;
          const clips = walk(treeOf({ ...props, tints: messy }, where)).filter(({ tag }) => tag === "clipPath").map(({ props: { id } }) => id);
          expect(clips, where).toEqual([`bt-${UID}`, `bt-${UID}-${first}`]);
          expect(markup({ ...props, tints: messy }), where).toBe(markup({ ...props, tints: [good] }));
        }
      }
    }
  });

  it("un uid con caracteres fuera de [A-Za-z0-9-] se escapa como _<hex>_, y uno que termina en -F<n> lleva un _ al final", () => {
    // Escritos a mano: estos ids los lee quien usa el paquete, así que no se derivan del código
    const t = tileById("D");
    const field = [...fieldLabels(t)].sort()[0];
    const cases: [uid: string, id: string][] = [
      ["12", "bt-12"],
      ["t0-3--2", "bt-t0-3--2"],
      ["mesa 7", "bt-mesa_20_7"],
      ["a_b", "bt-a_5f_b"],
      ["x-F3", "bt-x-F3_"],
      ["x-F3 ", "bt-x-F3_20_"],
    ];
    for (const [uid, id] of cases) {
      const clips = walk(treeOf({ t, turn: 0, detail: "full", tints: [{ label: field, fill: PAINT }] }, uid, uid)).filter(({ tag }) => tag === "clipPath").map(({ props: { id: clip } }) => clip);
      expect(clips, uid).toEqual([id, `${id}-${field}`]);
    }
  });
});

// ─── (3) El rect del tinte ───────────────────────────────────────────────────

describe("(3) el rect del tinte lleva sus atributos en un orden fijo", () => {
  it("x, y, width, height, fill, clip-path y, solo en el de la jugada, data-play=\"1\"; nada más", () => {
    let seen = 0;
    let plays = 0;
    for (const { name, ...props } of EVERY) {
      if (!props.tints?.length) continue;
      const rects = tagsIn(markup(props)).filter(({ tag, attrs }) => tag === "rect" && attrs.some(([attr, value]) => attr === "clip-path" && value.startsWith(`url(#bt-${UID}-`)));
      expect(rects, name).toHaveLength(props.tints.length);
      rects.forEach(({ attrs }, index) => {
        const { label, play } = props.tints![index];
        const wanted: (readonly [string, string])[] = [["x", "0"], ["y", "0"], ["width", "100"], ["height", "100"], ["fill", PAINT], ["clip-path", `url(#bt-${UID}-${label})`]];
        if (play) {
          wanted.push(["data-play", "1"]);
          plays++;
        }
        expect(attrs, `${name} ${label}`).toEqual(wanted);
        seen++;
      });
    }
    // Que de verdad se revisaron todos los tintes, los de la jugada y los otros
    expect(seen).toBe(EVERY.reduce((sum, { tints }) => sum + (tints?.length ?? 0), 0));
    expect(plays).toBe(EVERY.filter(({ tints }) => tints?.length).length);
    expect(seen).toBeGreaterThan(plays);
  });
});

// ─── (4) TileArt es una función pura: el árbol se recorre llamándola ─────────

describe("(4) TileArt se puede llamar como función: sin hooks, memo, forwardRef ni contexto", () => {
  it("TileArt es una función común (no un memo ni un forwardRef, que son objetos)", () => {
    expect(typeof TileArt).toBe("function");
  });

  it("llamarla fuera de un render no revienta: no usa hooks", () => {
    expect(() => TileArt({ t: BASE_TILES[0], uid: UID })).not.toThrow();
  });

  it("en las 24 losetas, 4 giros y 3 detalles, con y sin campos pintados, el árbol es solo etiquetas, Fragment y funciones", () => {
    for (const { name, ...props } of EVERY) expect(() => treeOf(props, name), name).not.toThrow();
  });

  it("el árbol que se recorre así es el mismo que React escribe", () => {
    // Si el recorrido se saltara algo, las pruebas de las otras cláusulas mirarían otro dibujo
    for (const { name, ...props } of EVERY.filter((_, index) => index % 7 === 0)) {
      const fromTree = walk(treeOf(props, name)).map(({ tag }) => tag);
      expect(fromTree, name).toEqual(tagsIn(markup(props)).map(({ tag }) => tag));
    }
  });
});

// ─── (5) Atributos en minúscula, sin class ───────────────────────────────────

/** Los atributos que TileArt escribe hoy. Uno nuevo cambia lo que el consumidor tiene que saber leer: se anota aquí a propósito. */
const ATTRIBUTES_TODAY = [
  "clip-path",
  "d",
  "data-play",
  "fill",
  "height",
  "id",
  "rx",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-width",
  "width",
  "x",
  "y",
];

describe("(5) ningún atributo con mayúscula (salvo viewBox) y sin class dentro de TileArt", () => {
  const attributes = once(() => new Set(EVERY.flatMap(({ name: _name, ...props }) => tagsIn(markup(props)).flatMap(({ attrs }) => attrs.map(([attr]) => attr)))));

  it("en el texto, ningún atributo trae mayúscula salvo viewBox (nada de patternUnits, gradientUnits, clipPathUnits…)", () => {
    expect([...attributes()].filter((attr) => attr !== "viewBox" && /[A-Z]/.test(attr))).toEqual([]);
  });

  it("no hay class en el texto ni className en el árbol (la clase tile-glyph es de TileSvg, por fuera)", () => {
    expect(attributes().has("class")).toBe(false);
    for (const { name, ...props } of EVERY) for (const node of walk(treeOf(props, name))) expect(node.props, `${name} <${node.tag}>`).not.toHaveProperty("className");
  });

  it("los atributos que escribe hoy son estos", () => {
    expect([...attributes()].sort()).toEqual(ATTRIBUTES_TODAY);
  });
});

// ─── (6) El viewBox de TileSvg ───────────────────────────────────────────────

describe("(6) el viewBox de TileSvg", () => {
  it("es -4 -4 112 112: la loseta de 100 con aire para el canto del cartón", () => {
    for (const t of BASE_TILES) {
      const svg = renderToStaticMarkup(h(TileSvg, { t, uid: UID, label: `Loseta ${t.id}` }));
      expect(svg, t.id).toMatch(/^<svg viewBox="-4 -4 112 112" /);
      expect(svg.match(/viewBox=/g), t.id).toHaveLength(1);
    }
  });
});

// ─── (7) Un tablero completo, leído por las copias del consumidor ────────────

// Las 72 losetas del juego base (cada una tantas veces como su count), en una
// mesa de 9 × 8 con coordenadas negativas también, cada una con su giro y
// todos sus campos pintados. Una de cada diez lleva su primer campo marcado
// como el de la jugada. Rellenos: los cinco colores y el patrón del empate.
const FILLS = [...Object.values(FIELD_TINT), "url(#tie)"];
const PLACED: Placed[] = BASE_TILES.flatMap((t) => Array.from({ length: t.count }, () => t)).map((t, index) => ({
  t,
  turn: TURNS[index % 4],
  x: (index % 9) - 4,
  y: Math.floor(index / 9) - 3,
  tints: [...fieldLabels(t)].sort().map((label, j) => ({ label, fill: FILLS[(index + j) % FILLS.length], play: index % 10 === 0 && j === 0 })),
}));
const GLOW = { x: 1, y: 1 };
// Un cuadro por detalle. El de 72 losetas, en la vida real, sale en micro (el
// encuadre es ancho); full es el más pesado y es el que se mide contra el tope.
const FRAMES = { full: once(() => boardFrame(PLACED, GLOW, "full")), mini: once(() => boardFrame(PLACED, GLOW, "mini")), micro: once(() => boardFrame(PLACED, GLOW, "micro")) } satisfies Record<TileDetail, () => string>;
const frame = FRAMES.full;

describe("(7) un tablero de 72 losetas, como lo lee un consumidor que lee el SVG como texto", () => {
  it("son 72 losetas, como en la caja", () => {
    expect(PLACED).toHaveLength(72);
  });

  it("en detalle completo (el más pesado) pesa menos que el tope del consumidor (1024 × 1024 caracteres)", () => {
    // Medido el 2026-12-28 con react-dom 19.2.4: 261 749 caracteres, el 25 % del
    // tope (1 048 576); quedan 786 827 de margen. Si un cambio al dibujo lo
    // acerca al tope, los cuadros de una partida larga empiezan a fallar sin
    // video. El mensaje de abajo dice cuánto pesa cuando falla.
    expect(MAX_SVG).toBe(1024 * 1024);
    expect(frame().length, `el cuadro pesa ${frame().length} caracteres`).toBeLessThan(MAX_SVG);
    // Los otros detalles dibujan menos: si alguno pesara más, el tope se mediría en el que no es
    for (const detail of ["mini", "micro"] as const) expect(FRAMES[detail]().length, detail).toBeLessThan(frame().length);
  });

  describe.each(DETAILS)("en detalle %s", (detail) => {
    const current = () => FRAMES[detail]();

    it("el revisor de etiquetas lo acepta entero", () => {
      expect(() => checkSafe(current())).not.toThrow();
    });

    it("TINT encuentra justo los campos que se pintaron, en orden, y distingue el de la jugada", () => {
      const found = [...current().matchAll(TINT)].map(([, fill, play]) => ({ fill, play: Boolean(play) }));
      const painted = PLACED.flatMap(({ tints }) => tints.map(({ fill, play }) => ({ fill, play: Boolean(play) })));
      expect(found).toEqual(painted);
      expect(found.filter(({ play }) => play).length).toBeGreaterThan(0);
    });

    it("TILE encuentra justo las losetas puestas, con sus coordenadas", () => {
      expect(tilesOf(current())).toEqual(PLACED.map(({ x, y }) => [x * 100, y * 100]));
      // Y lo hace con la forma que promete la cláusula 2: el clipPath justo después del <g> de la loseta
      expect([...current().matchAll(TILE)]).toHaveLength(72);
    });

    it("el renombre de ids no deja ningún bt- sin tocar", () => {
      expect(current()).toContain("bt-");
      expect(renamed(current())).not.toContain("bt-");
    });

    it("su lector del cuadro lo separa sin toparse con nada que no sepa leer, y cada loseta es justo la de TileArt", () => {
      const read = readFrame(current());
      expect(read.tiles.map(({ x, y }) => [x, y])).toEqual(PLACED.map(({ x, y }) => [x, y]));
      read.tiles.forEach(({ svg }, index) => {
        const { t, turn, tints } = PLACED[index];
        expect(svg, `loseta ${index}`).toBe(inlineColors(markup({ t, turn, detail, tints }, String(index))));
      });
      expect(read.glow).toEqual([[GLOW.x, GLOW.y]]);
      expect(read.pieces).toHaveLength(1);
    });
  });
});

// ─── El renderizador propio del consumidor ───────────────────────────────────
//
// Hay quien no usa react-dom para pasar TileArt a texto: lo recorre a mano
// (markup, en el fixture). Ese recorrido escribe los props a su manera: un
// true sale "true", xlinkHref sale xlink-href, suppressHydrationWarning se
// escribe. Mientras TileArt no traiga nada de eso, su texto es idéntico al de
// React; esta prueba es la que avisa si deja de serlo.

describe("el renderizador propio del consumidor escribe lo mismo que React", () => {
  it("en las 24 losetas, 4 giros y 3 detalles, con y sin campos pintados, el texto es idéntico", () => {
    for (const { name, ...props } of EVERY) expect(consumerMarkup(h(TileArt, { ...props, uid: UID })), name).toBe(markup(props));
  });

  it("con los colores escritos no queda nada que un <img> no sepa leer", () => {
    for (const { name, ...props } of EVERY) expect(inlineColors(consumerMarkup(h(TileArt, { ...props, uid: UID }))), name).not.toMatch(/class=|var\(|undefined|NaN|\[object/);
  });

  it("el reverso, también: TileBack sale igual por los dos caminos", () => {
    for (const size of [undefined, 34, 96]) expect(consumerMarkup(h(TileBack, { size })), String(size)).toBe(renderToStaticMarkup(h(TileBack, { size })));
  });
});

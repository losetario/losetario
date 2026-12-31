// El área de pruebas: el estado que viaja en la URL, el JSX que se copia y
// el primer dibujo (el que trae el HTML del build, antes de hidratar).
import { BASE_TILES, tileById } from "losetario";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Playground from "../src/components/play/Playground";
import { DEFAULT_STATE, jsxFor, nextTurn, readState, turnDelta, writeState, type PlayState } from "../src/components/play/state";
import { describeTile } from "../src/lib/describe";

describe("estado en la URL", () => {
  it("sin nada en la URL, el de fábrica; y el de fábrica no escribe nada", () => {
    expect(readState("")).toEqual(DEFAULT_STATE);
    expect(writeState(DEFAULT_STATE)).toBe("");
  });

  it("lee cada campo, con o sin «?»", () => {
    const s = readState("?t=W&turn=270&detail=micro&houses=village&palette=night");
    expect(s).toEqual({ id: "W", turn: 270, detail: "micro", houses: "village", palette: "night" });
    expect(readState("t=W&turn=270&detail=micro&houses=village&palette=night")).toEqual(s);
  });

  it("acepta la letra en minúscula", () => {
    expect(readState("?t=r").id).toBe("R");
  });

  it("lo que no entiende lo ignora y deja el de fábrica", () => {
    expect(readState("?t=Z&turn=45&detail=huge&houses=castle&palette=noon")).toEqual(DEFAULT_STATE);
    expect(readState("?t=&turn=&detail=")).toEqual(DEFAULT_STATE);
    expect(readState("?t=toString&turn=constructor")).toEqual(DEFAULT_STATE);
  });

  it("ida y vuelta: todo estado se lee igual a como se escribió", () => {
    const states: PlayState[] = [];
    for (const t of BASE_TILES)
      for (const turn of [0, 90, 180, 270] as const)
        for (const detail of ["full", "mini", "micro"] as const)
          for (const houses of [undefined, "town", "village"] as const)
            for (const palette of ["day", "night"] as const) states.push({ id: t.id, turn, detail, houses, palette });
    for (const s of states) expect(readState(writeState(s))).toEqual(s);
  });

  it("solo escribe lo que cambió", () => {
    expect(writeState({ ...DEFAULT_STATE, turn: 90 })).toBe("turn=90");
    expect(writeState({ ...DEFAULT_STATE, id: "X", palette: "night" })).toBe("t=X&palette=night");
  });
});

describe("el giro", () => {
  it("nextTurn da la vuelta entera", () => {
    expect([0, 90, 180, 270].map((t) => nextTurn(t as 0))).toEqual([90, 180, 270, 0]);
  });

  it("turnDelta va por el camino corto", () => {
    expect(turnDelta(0, 90)).toBe(90);
    expect(turnDelta(270, 0)).toBe(90);
    expect(turnDelta(0, 270)).toBe(-90);
    expect(turnDelta(90, 0)).toBe(-90);
    expect(turnDelta(0, 180)).toBe(180);
    expect(turnDelta(90, 90)).toBe(0);
  });
});

describe("el JSX que se copia", () => {
  it("de fábrica: colores de día, uid, tamaño, detalle y nombre; sin turn ni houses", () => {
    const code = jsxFor(DEFAULT_STATE, describeTile(tileById("D"), 0, "es"));
    expect(code).toContain('import { TileSvg, tileById, cssVariables, DAY } from "losetario";');
    expect(code).toContain("${cssVariables(DAY)}");
    expect(code).toContain('t={tileById("D")}');
    expect(code).toContain('uid="loseta-d"');
    expect(code).toContain("size={320}");
    expect(code).toContain('detail="full"');
    expect(code).toContain('label="Ciudad al norte, camino de este a oeste"');
    expect(code).not.toContain("turn=");
    expect(code).not.toContain("houses=");
  });

  it("con todo puesto: NIGHT, turn y houses", () => {
    const code = jsxFor({ id: "R", turn: 90, detail: "mini", houses: "village", palette: "night" }, "Nombre");
    expect(code).toContain("cssVariables, NIGHT }");
    expect(code).toContain("${cssVariables(NIGHT)}");
    expect(code).not.toContain("DAY");
    expect(code).toContain("turn={90}");
    expect(code).toContain('detail="mini"');
    expect(code).toContain('houses="village"');
  });
});

describe("el primer dibujo", () => {
  const html = renderToStaticMarkup(<Playground />);

  it("la loseta grande lleva el nombre de describeTile, con ancho y alto", () => {
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Ciudad al norte, camino de este a oeste"');
    expect(html).toMatch(/width="320" height="320"/);
    expect(html.match(/role="img"/g)).toHaveLength(1);
  });

  it("cada control nativo tiene su etiqueta", () => {
    const select = html.match(/<select id="([^"]+)"/);
    expect(select).not.toBeNull();
    expect(html).toContain(`for="${select![1]}"`);
    expect(html.match(/<option /g)).toHaveLength(24);
    for (const legend of ["Giro", "Detalle", "Casas", "Paleta"]) expect(html).toContain(`<legend>${legend}</legend>`);
    // Cada radio va dentro de su <label>.
    expect(html.match(/<input type="radio"/g)).toHaveLength(4 + 3 + 3 + 2);
    expect(html.match(/<label class="play-opcion"><input type="radio"/g)).toHaveLength(12);
  });

  it("muestra el JSX de fábrica y nada de null, undefined ni NaN", () => {
    expect(html).toContain("tileById(&quot;D&quot;)");
    expect(html).not.toMatch(/>(null|undefined|NaN)</);
    expect(html).not.toMatch(/="(NaN|undefined)"/);
  });
});

describe("el área en inglés", () => {
  const html = renderToStaticMarkup(<Playground lang="en" />);

  it("la loseta y las opciones llevan el nombre en inglés", () => {
    expect(html).toContain('aria-label="City to the north, road from east to west"');
    expect(html.match(/role="img"/g)).toHaveLength(1);
    expect(html).toContain("D · City to the north, road from east to west");
  });

  it("leyendas, botones y etiquetas en inglés, con la misma estructura", () => {
    for (const legend of ["Turn", "Detail", "Houses", "Palette"]) expect(html).toContain(`<legend>${legend}</legend>`);
    expect(html).toContain('aria-label="Tile controls"');
    for (const word of [">Tile<", "Turn 90° clockwise", "The JSX for this tile", "Copy JSX", ">Full<", ">Town<", ">Village<", ">From the detail<", ">Day<", ">Night<"]) expect(html).toContain(word);
    expect(html.match(/<label class="play-opcion"><input type="radio"/g)).toHaveLength(12);
    expect(html.match(/<option /g)).toHaveLength(24);
  });

  it("no queda texto en español a la vista", () => {
    expect(html).not.toMatch(/Loseta|Giro|Detalle|Casas|Paleta|Copiar|Completo|Pueblo|Aldea|Ciudad|camino/);
  });

  it("sin lang, el área sigue igual que antes", () => {
    expect(renderToStaticMarkup(<Playground />)).toBe(renderToStaticMarkup(<Playground lang="es" />));
  });

  it("el JSX en inglés cambia solo el nombre de la función y el label", () => {
    const es = jsxFor(DEFAULT_STATE, "Nombre");
    const en = jsxFor(DEFAULT_STATE, "Nombre", "en");
    expect(en).toContain("export default function Tile()");
    expect(en.replace("function Tile()", "function Loseta()")).toBe(es);
  });
});

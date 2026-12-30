import { describe, expect, it } from "vitest";
import PACKAGE from "../package.json?raw";
import FIELDS_SOURCE from "./entries/fields.ts?raw";
import PALETTE_SOURCE from "./entries/palette.ts?raw";
import SPOTS_SOURCE from "./entries/spots.ts?raw";
import TILE_ART_SOURCE from "./entries/TileArt.ts?raw";
import TILE_BACK_SOURCE from "./entries/TileBack.ts?raw";
import TILES_SOURCE from "./entries/tiles.ts?raw";
import INDEX_SOURCE from "./index.ts?raw";
import * as drawn from "./drawn";
import * as fields from "./fields";
import * as palette from "./palette";
import * as shapes from "./shapes";
import * as spots from "./spots";
import * as tiles from "./tiles";
import * as tileArt from "./TileArt";
import * as tileBack from "./TileBack";
import * as tints from "./tints";
import * as turn from "./turn";

// Qué sale por cada puerta del paquete, escrito a mano. Esta lista es la API:
// si un nombre aparece o desaparece de una puerta, esta prueba falla y obliga a
// decidirlo a propósito (y a contarlo en el CHANGELOG).
//
//   package.json "exports"          ¿solo estas claves, sin "*"?
//        │                          (cada destino, de ./dist/X.js a su fuente)
//        ├── "."          → src/index.ts            ┐
//        ├── "./TileArt"  → src/entries/TileArt.ts  │  Object.keys(módulo)
//        ├── "./TileBack" → src/entries/TileBack.ts │  ──────────────────▶ ¿igual a la lista?
//        ├── …                                      │
//        └── "./palette"  → src/entries/palette.ts  ┘
//
// Solo se ven los nombres de ejecución: los tipos (BaseTile, TileId, Turn,
// FieldTint…) no existen cuando la prueba corre, así que aquí no se pueden
// comparar. Esos los van a fijar las pruebas de tipos, cuando el paquete
// compile sus declaraciones.

/** Lo que sale por cada subruta, valor por valor. */
const ENTRIES = {
  TileArt: ["detailFor", "MICRO_BELOW_PX", "MINI_BELOW_PX", "TileArt", "TileSvg"],
  // TOWER sale solo por aquí: hay quien lo usa desde esta ruta. Por la raíz no.
  TileBack: ["TileBack", "TOWER"],
  // TilesError vive en errors.ts; tiles.ts lo reexporta, así esta puerta lee de un solo módulo.
  tiles: ["BASE_TILES", "fromLab", "isTileId", "LAB_LAYOUT", "LAB_LETTER", "layoutOf", "rotateEdges", "tileById", "TilesError", "toTurn", "TURNS"],
  // figure* son los nombres de verdad; meeple* sus alias @deprecated (el mismo valor), vivos todo 1.x.
  spots: ["anchorOf", "drawnAt", "elementAt", "FIGURE_SIZE", "figureBox", "figureSize", "figureSpan", "holdFor", "labelAt", "MEEPLE_SIZE", "meepleBox", "meepleSize", "meepleSpan", "poseOf", "shapeOf"],
  fields: ["fieldPath"],
  palette: ["cssVariables", "DAY", "inlineColors", "NIGHT"],
} as const satisfies Record<string, readonly string[]>;

type Entry = keyof typeof ENTRIES;

/** Cada subruta y el archivo que la sirve. Si el import falla, el archivo no existe. */
const LOADERS: Record<Entry, () => Promise<Record<string, unknown>>> = {
  TileArt: () => import("./entries/TileArt"),
  TileBack: () => import("./entries/TileBack"),
  tiles: () => import("./entries/tiles"),
  spots: () => import("./entries/spots"),
  fields: () => import("./entries/fields"),
  palette: () => import("./entries/palette"),
};

/**
 * El módulo que define lo que deja salir cada subruta. Una puerta reexporta
 * por lista, y una lista admite alias (`DAY as NIGHT`): los nombres seguirían
 * cuadrando pero los valores saldrían cambiados. Por eso se compara valor por
 * valor contra el original.
 */
const SOURCES_OF: Record<Entry, Record<string, unknown>> = {
  TileArt: tileArt,
  TileBack: tileBack,
  tiles,
  spots,
  fields,
  palette,
};

/** Lo que solo sale por la raíz. */
const ROOT_ONLY = ["fieldLabels", "tileUid", "tintPathOf", "usableTints"];

/** Lo que las subrutas tienen y la raíz no. */
const NOT_IN_ROOT = ["TOWER"];

/**
 * Lo que el paquete usa por dentro y no sale por ninguna puerta. Siguen
 * exportados por su propio archivo (las pruebas y las herramientas los
 * importan con rutas relativas), pero quien usa el paquete no los ve.
 * Los tipos internos Side y City tampoco salen, pero eso no se ve al correr.
 */
const INTERNAL = [
  "CITY_PATH", "ROADS", "capPath", "capWall", "CAP_DEPTH", "SIDE_TURN", "BAND_DEPTH", "NORTH_WALL", "BAND_SOUTH_WALL", "SOUTH_WALL",
  "SOUTH_FIELD_TOP", "CORNER_WALL", "TWIN_WALL", "GATE", "noTile", "tileDrawing", "draw", "shortNumber",
];

const sorted = (names: readonly string[]) => [...names].sort();
const namesOf = (module: Record<string, unknown>) => Object.keys(module).sort();
const ENTRY_NAMES = Object.keys(ENTRIES) as Entry[];

/** Cada puerta abierta, con lo que deja salir. La raíz va primero. */
async function allDoors(): Promise<[string, string[]][]> {
  const root = await import("./index");
  const doors: [string, string[]][] = [[".", namesOf(root)]];
  for (const entry of ENTRY_NAMES) doors.push([`./${entry}`, namesOf(await LOADERS[entry]())]);
  return doors;
}

describe("cada subruta deja salir exactamente su lista", () => {
  it.each(ENTRY_NAMES)("losetario/%s", async (entry) => {
    expect(namesOf(await LOADERS[entry]())).toEqual(sorted(ENTRIES[entry]));
  });

  it.each(ENTRY_NAMES)("losetario/%s entrega el mismo valor que el módulo que lo define", async (entry) => {
    const door = await LOADERS[entry]();
    for (const name of ENTRIES[entry]) expect(door[name], `${name} de ./${entry}`).toBe(SOURCES_OF[entry][name]);
  });
});

describe("la raíz", () => {
  it("es la unión de las seis subrutas, sin TOWER, más fieldLabels, tintPathOf, usableTints y tileUid", async () => {
    const union = ENTRY_NAMES.flatMap((entry) => ENTRIES[entry]).filter((name) => !NOT_IN_ROOT.includes(name));
    expect(namesOf(await import("./index"))).toEqual(sorted([...union, ...ROOT_ONLY]));
  });

  it("cada nombre de la raíz sale con el mismo valor que en su subruta (no es otra copia)", async () => {
    const root: Record<string, unknown> = await import("./index");
    for (const entry of ENTRY_NAMES) {
      const door = await LOADERS[entry]();
      for (const name of ENTRIES[entry]) if (!NOT_IN_ROOT.includes(name)) expect(root[name], `${name} de ./${entry}`).toBe(door[name]);
    }
  });

  it("lo que sale solo por la raíz es el valor de su módulo, sin alias cruzados", async () => {
    const root: Record<string, unknown> = await import("./index");
    const own: Record<string, unknown> = tints;
    for (const name of ROOT_ONLY) expect(root[name], name).toBe(own[name]);
  });
});

/**
 * Cada destino de "exports", tal como se publica, traducido a su fuente.
 * package.json apunta a lo compilado; la prueba corre sobre src/:
 *
 *   { "types": "./dist/entries/tiles.d.ts", "default": "./dist/entries/tiles.js" }
 *        │                                              │
 *        └── tienen que nombrar el mismo archivo ───────┘
 *                              │
 *                              ▼
 *                    ./src/entries/tiles.ts  (lo que tsdown compila a ese .js)
 *
 * Si el destino no tiene esa forma (otro orden, otra condición, un string
 * suelto, .d.ts y .js que no calzan), devuelve null y la prueba falla.
 */
function sourceOf(target: unknown): string | null {
  if (typeof target !== "object" || target === null) return null;
  const { types, default: main } = target as Record<string, unknown>;
  // types va primero: así lo leen TypeScript y attw. Sin require ni import: el paquete es ESM puro.
  if (Object.keys(target).join() !== "types,default" || typeof main !== "string") return null;
  const js = /^\.\/dist\/(.+)\.js$/.exec(main);
  if (!js || types !== `./dist/${js[1]}.d.ts`) return null;
  return `./src/${js[1]}.ts`;
}

describe("el campo exports del package.json", () => {
  const exportsField = (JSON.parse(PACKAGE) as { exports: Record<string, unknown> }).exports;
  const doors = Object.entries(exportsField).filter(([key]) => key !== "./package.json");

  it("tiene exactamente la raíz, las seis subrutas y ./package.json", () => {
    const keys = [".", ...ENTRY_NAMES.map((entry) => `./${entry}`), "./package.json"];
    expect(Object.keys(exportsField).sort()).toEqual(sorted(keys));
  });

  it("ninguna clave ni destino usa comodín", () => {
    const withStar = Object.entries(exportsField).filter(([key, target]) => key.includes("*") || JSON.stringify(target).includes("*"));
    expect(withStar).toEqual([]);
  });

  // Una sola prueba para las tres cosas, puerta por puerta:
  //   1. el destino es el par publicado { types, default } hacia dist/;
  //   2. traducido, nombra src/index.ts o su archivo de src/entries/;
  //   3. esa fuente existe y entrega la lista de la puerta.
  // Para el 3 se carga la ruta traducida, no LOADERS: si el archivo no existe,
  // el import falla; si es otro, sus nombres o sus valores no cuadran.
  it("cada puerta publica su par en dist/ y lleva a su fuente, que existe y entrega su lista", async () => {
    expect(exportsField["./package.json"]).toBe("./package.json");
    for (const [door, target] of doors) {
      const source = sourceOf(target);
      const entry = door.slice(2) as Entry;
      expect(source, `${door}: ${JSON.stringify(target)}`).toBe(door === "." ? "./src/index.ts" : `./src/entries/${entry}.ts`);
      // La ruta es relativa a la raíz del paquete; este archivo vive en src/
      const module: Record<string, unknown> = await import(/* @vite-ignore */ source!.replace(/^\.\/src\//, "./"));
      const expected = door === "." ? namesOf(await import("./index")) : sorted(ENTRIES[entry]);
      expect(namesOf(module), door).toEqual(expected);
      if (door !== ".") for (const name of ENTRIES[entry]) expect(module[name], `${name} de ${door}`).toBe(SOURCES_OF[entry][name]);
    }
  });
});

describe("lo interno no sale por ninguna puerta", () => {
  it("ningún nombre de la lista de internos sale por la raíz ni por una subruta", async () => {
    const leaks = (await allDoors()).flatMap(([door, names]) => names.filter((name) => INTERNAL.includes(name)).map((name) => `${door}: ${name}`));
    expect(leaks).toEqual([]);
  });

  it("los internos de la lista siguen existiendo en su archivo (si no, la lista ya no vigila nada)", () => {
    const own = new Set([...Object.keys(tiles), ...Object.keys(shapes), ...Object.keys(tileArt)]);
    expect(INTERNAL.filter((name) => !own.has(name))).toEqual([]);
  });

  it("de los módulos internos solo sale lo que está en alguna lista pública", async () => {
    const published = new Set((await allDoors()).flatMap(([, names]) => names));
    const internalModules = { drawn, shapes, tiles, tileArt, turn };
    const allowed = new Set([...ENTRY_NAMES.flatMap((entry) => ENTRIES[entry]), ...ROOT_ONLY]);
    const leaks = Object.entries(internalModules).flatMap(([module, exported]) =>
      Object.keys(exported).filter((name) => published.has(name) && !allowed.has(name)).map((name) => `${module}: ${name}`),
    );
    expect(leaks).toEqual([]);
    // Y los que se sabe que son internos, de verdad no salen.
    for (const name of ["CELL", "CELLS", "elementsOf", "quartersToDegrees", "houses", "towers"]) expect(published.has(name), name).toBe(false);
  });
});

describe("las puertas reexportan por lista, nunca con export *", () => {
  // Se lee el código como texto, sin comentarios: el comentario de la raíz
  // nombra "export *" justamente para decir que no se usa.
  const SOURCES: Record<string, string> = {
    "index.ts": INDEX_SOURCE,
    "entries/TileArt.ts": TILE_ART_SOURCE,
    "entries/TileBack.ts": TILE_BACK_SOURCE,
    "entries/tiles.ts": TILES_SOURCE,
    "entries/spots.ts": SPOTS_SOURCE,
    "entries/fields.ts": FIELDS_SOURCE,
    "entries/palette.ts": PALETTE_SOURCE,
  };
  const code = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

  it("hay un archivo leído por cada subruta, más la raíz", () => {
    expect(Object.keys(SOURCES).sort()).toEqual(sorted(["index.ts", ...ENTRY_NAMES.map((entry) => `entries/${entry}.ts`)]));
    for (const [file, source] of Object.entries(SOURCES)) expect(code(source), file).toMatch(/export\s*\{/);
  });

  it.each(Object.keys(SOURCES))("%s no usa export *", (file) => {
    expect(code(SOURCES[file])).not.toMatch(/export\s*\*/);
  });
});

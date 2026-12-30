// El nombre de una loseta EN SU GIRO, para su aria-label o su leyenda.
//
// Lee los lados de la librería ya girados (rotateEdges) y cuántas ciudades y
// caminos distintos hay (layoutOf), así que a 90° la ciudad ya no está al norte:
//
//   D, 0°    «Ciudad al norte, camino de este a oeste»
//   D, 90°   «Ciudad al este, camino de norte a sur»
//   H, 0°    «Dos ciudades, al norte y al sur»
//   X, 0°    «Cruce de cuatro caminos»
//
// Pasa a la librería en 1.1, cuando el texto esté asentado en los dos idiomas.
import { layoutOf, rotateEdges, type BaseTile, type Turn } from "losetario";

export type Lang = "es" | "en";

type Words = {
  sides: [string, string, string, string];
  to: (side: string) => string;
  and: string;
  monastery: string;
  monasteryAlone: string;
  city: string;
  shield: string;
  twoCities: (a: string, b: string) => string;
  cityAcross: (a: string, b: string) => string;
  cityTwoSides: (a: string, b: string) => string;
  cityThree: string;
  cityFour: string;
  field: (side: string) => string;
  road: (side: string) => string;
  roadAcross: (a: string, b: string) => string;
  crossThree: (a: string, b: string, c: string) => string;
  crossFour: string;
};

const WORDS: Record<Lang, Words> = {
  es: {
    sides: ["norte", "este", "sur", "oeste"],
    to: (s) => `al ${s}`,
    and: "y",
    monastery: "monasterio",
    monasteryAlone: "monasterio rodeado de campo",
    city: "ciudad",
    shield: "con escudo",
    twoCities: (a, b) => `dos ciudades, al ${a} y al ${b}`,
    cityAcross: (a, b) => `ciudad de ${a} a ${b}`,
    cityTwoSides: (a, b) => `ciudad al ${a} y al ${b}`,
    cityThree: "ciudad en tres lados",
    cityFour: "ciudad en los cuatro lados",
    field: (s) => `campo al ${s}`,
    road: (s) => `camino al ${s}`,
    roadAcross: (a, b) => `camino de ${a} a ${b}`,
    crossThree: (a, b, c) => `cruce de caminos al ${a}, ${b} y ${c}`,
    crossFour: "cruce de cuatro caminos",
  },
  en: {
    sides: ["north", "east", "south", "west"],
    to: (s) => `to the ${s}`,
    and: "and",
    monastery: "monastery",
    monasteryAlone: "monastery surrounded by fields",
    city: "city",
    shield: "with a shield",
    twoCities: (a, b) => `two cities, to the ${a} and ${b}`,
    cityAcross: (a, b) => `city from ${a} to ${b}`,
    cityTwoSides: (a, b) => `city to the ${a} and ${b}`,
    cityThree: "city on three sides",
    cityFour: "city on all four sides",
    field: (s) => `field to the ${s}`,
    road: (s) => `road to the ${s}`,
    roadAcross: (a, b) => `road from ${a} to ${b}`,
    crossThree: (a, b, c) => `crossroads to the ${a}, ${b} and ${c}`,
    crossFour: "four-way crossroads",
  },
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Cuántos elementos distintos de una clase («C», «R») trae la grilla 5×5 de la loseta. */
function countOf(tile: BaseTile, turn: Turn, prefix: string): number {
  const labels = new Set(layoutOf(tile.id, turn).flat().filter((l) => l.startsWith(prefix)));
  return labels.size;
}

export function describeTile(tile: BaseTile, turn: Turn = 0, lang: Lang = "es"): string {
  const w = WORDS[lang];
  const edges = rotateEdges(tile.edges, turn);
  const sidesOf = (kind: string) => edges.flatMap((e, i) => (e === kind ? [w.sides[i]!] : []));
  const cities = sidesOf("ciudad");
  const roads = sidesOf("camino");
  const fields = sidesOf("campo");
  const parts: string[] = [];

  if (tile.monastery) parts.push(roads.length === 0 ? w.monasteryAlone : w.monastery);

  if (cities.length > 0) {
    let city: string;
    const [a, b] = cities as [string, string];
    if (cities.length === 1) city = `${w.city} ${w.to(a)}`;
    else if (cities.length === 2 && countOf(tile, turn, "C") > 1) city = w.twoCities(a, b);
    else if (cities.length === 2) {
      // Opuestos (norte y sur, este y oeste) o vecinos (una esquina).
      const opposite = (edges[0] === "ciudad" && edges[2] === "ciudad") || (edges[1] === "ciudad" && edges[3] === "ciudad");
      city = opposite ? w.cityAcross(a, b) : w.cityTwoSides(a, b);
    } else if (cities.length === 3) city = w.cityThree;
    else city = w.cityFour;
    if (tile.hasShield) city += ` ${w.shield}`;
    parts.push(city);
    // Una ciudad de tres lados deja uno abierto: si es campo, se nombra.
    if (cities.length === 3 && fields.length === 1) parts.push(w.field(fields[0]!));
  }

  if (roads.length === 1) parts.push(w.road(roads[0]!));
  else if (roads.length === 2) parts.push(w.roadAcross(roads[0]!, roads[1]!));
  else if (roads.length === 3) parts.push(w.crossThree(roads[0]!, roads[1]!, roads[2]!));
  else if (roads.length === 4) parts.push(w.crossFour);

  return capital(parts.join(", "));
}

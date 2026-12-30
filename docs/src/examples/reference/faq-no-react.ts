// Sin React: solo datos y texto. Estas entradas no importan React.
import { shapeOf } from "losetario/spots";
import { layoutOf } from "losetario/tiles";
import { DAY } from "losetario/palette";

// El esquema de la D: cada elemento de su grilla, pintado según qué es.
const COLOR: Record<string, string> = { C: DAY["--tg-city"], R: DAY["--tg-road"], F: DAY["--tg-grass"], M: DAY["--tg-building"] };
const labels = [...new Set(layoutOf("D", 0).flat())];
const paths = labels.map((label) => `<path d="${shapeOf("D", label) ?? ""}" fill="${COLOR[label[0]] ?? "none"}"/>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128" role="img" aria-label="Esquema de la D: ciudad, camino y dos campos">${paths.join("")}</svg>`;

export default svg;

// No React: only data and text. These entry points do not import React.
import { shapeOf } from "losetario/spots";
import { layoutOf } from "losetario/tiles";
import { DAY } from "losetario/palette";

// The diagram of tile D: each feature of its grid, painted by what it is.
const COLOR: Record<string, string> = { C: DAY["--tg-city"], R: DAY["--tg-road"], F: DAY["--tg-grass"], M: DAY["--tg-building"] };
const labels = [...new Set(layoutOf("D", 0).flat())];
const paths = labels.map((label) => `<path d="${shapeOf("D", label) ?? ""}" fill="${COLOR[label[0]] ?? "none"}"/>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="128" height="128" role="img" aria-label="Diagram of tile D: city, road and two fields">${paths.join("")}</svg>`;

export default svg;

// A tile as SVG text, and that text inside an <img>.
//
//   TileSvg ──► renderToStaticMarkup ──► + xmlns ──► inlineColors(DAY) ──► text ready
//
// An <img> does not read the page's stylesheet, so the var(--tg-*) variables
// would have no value. inlineColors writes the real colours.
// And without xmlns, a standalone SVG is not drawn.
import { renderToStaticMarkup } from "react-dom/server";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Tile R as SVG text, with its colours written in and its xmlns. */
export function tileAsText(): string {
  const markup = renderToStaticMarkup(<TileSvg t={tileById("R")} uid="r-texto" size={160} />);
  return inlineColors(markup.replace("<svg ", `<svg xmlns="${SVG_NS}" `), DAY);
}

export default function AsImage() {
  const src = `data:image/svg+xml,${encodeURIComponent(tileAsText())}`;
  return <img src={src} width={160} height={160} alt="City on three sides, field to the south" />;
}

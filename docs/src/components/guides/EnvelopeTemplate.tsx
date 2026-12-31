// La plantilla de la envolvente: el dibujo, el enlace para bajarla y sus vértices.
//
//   <EnvelopeTemplate pose="standing" />   la de pie (38 × 48)
//   <EnvelopeTemplate pose="lying" />      la acostada (40 × 40)
//
// El archivo que se baja es el mismo SVG que se ve, con xmlns y los colores
// escritos. Va como data: en el enlace, así no hace falta un archivo aparte.
import type { FigurePose } from "losetario";
import { areaOf, ENVELOPE, ENVELOPE_GRID, templateSvg } from "./envelope";

type Lang = "es" | "en";

// El nombre de cada pose y el del archivo que se baja, en los dos idiomas del sitio.
const NAMES: Record<Lang, Record<FigurePose, { title: string; file: string }>> = {
  es: {
    standing: { title: "de pie", file: "envolvente-de-pie.svg" },
    lying: { title: "acostada", file: "envolvente-acostada.svg" },
  },
  en: {
    standing: { title: "standing", file: "envelope-standing.svg" },
    lying: { title: "lying", file: "envelope-lying.svg" },
  },
};

// En español el decimal va con coma; en inglés, con punto.
const decimal = (n: number, lang: Lang) => (lang === "es" ? String(n).replace(".", ",") : String(n));

export default function EnvelopeTemplate({ pose, lang = "es" }: { pose: FigurePose; lang?: Lang }) {
  const svg = templateSvg(pose);
  const [width, height] = ENVELOPE_GRID[pose];
  const { title, file } = NAMES[lang][pose];
  const area = decimal(areaOf(ENVELOPE[pose]), lang);
  const size = (
    <span className="lamina-mono">
      {width} × {height}
    </span>
  );
  if (lang === "en")
    return (
      <figure className="lamina-figura">
        <img src={href(svg)} width={width * 5} height={height * 5} alt={`Template for the ${title} figure: a box of ${width} by ${height} cells with the envelope polygon inside`} />
        <figcaption>
          {title === "standing" ? "Standing" : "Lying"} figure: a box of {size} cells, an envelope of <span className="lamina-mono">{area}</span> cells².{" "}
          <a href={href(svg)} download={file}>
            Download {file}
          </a>
        </figcaption>
      </figure>
    );
  return (
    <figure className="lamina-figura">
      <img src={href(svg)} width={width * 5} height={height * 5} alt={`Plantilla de la ficha ${title}: una caja de ${width} por ${height} celdas con el polígono de la envolvente adentro`} />
      <figcaption>
        Ficha {title}: caja de <span className="lamina-mono">{width} × {height}</span> celdas, envolvente de{" "}
        <span className="lamina-mono">{area}</span> celdas². <a href={href(svg)} download={file}>Descargar {file}</a>
      </figcaption>
    </figure>
  );
}

/** El SVG como enlace data:, para verlo y para bajarlo sin un archivo aparte. */
const href = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Los vértices de una pose, listos para pegar en points="…": «20.5,4.5  24,5.5 …». */
export function Vertices({ pose }: { pose: FigurePose }) {
  return <code>{ENVELOPE[pose].map(([x, y]) => `${x},${y}`).join("  ")}</code>;
}

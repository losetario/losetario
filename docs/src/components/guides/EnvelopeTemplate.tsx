// La plantilla de la envolvente: el dibujo, el enlace para bajarla y sus vértices.
//
//   <EnvelopeTemplate pose="standing" />   la de pie (38 × 48)
//   <EnvelopeTemplate pose="lying" />      la acostada (40 × 40)
//
// El archivo que se baja es el mismo SVG que se ve, con xmlns y los colores
// escritos. Va como data: en el enlace, así no hace falta un archivo aparte.
import type { FigurePose } from "losetario";
import { areaOf, ENVELOPE, ENVELOPE_GRID, templateSvg } from "./envelope";

const NAMES: Record<FigurePose, { title: string; file: string }> = {
  standing: { title: "de pie", file: "envolvente-de-pie.svg" },
  lying: { title: "acostada", file: "envolvente-acostada.svg" },
};

const decimal = (n: number) => String(n).replace(".", ",");

export default function EnvelopeTemplate({ pose }: { pose: FigurePose }) {
  const svg = templateSvg(pose);
  const [width, height] = ENVELOPE_GRID[pose];
  const { title, file } = NAMES[pose];
  const href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return (
    <figure className="lamina-figura">
      <img src={href} width={width * 5} height={height * 5} alt={`Plantilla de la ficha ${title}: una caja de ${width} por ${height} celdas con el polígono de la envolvente adentro`} />
      <figcaption>
        Ficha {title}: caja de <span className="lamina-mono">{width} × {height}</span> celdas, envolvente de{" "}
        <span className="lamina-mono">{decimal(areaOf(ENVELOPE[pose]))}</span> celdas². <a href={href} download={file}>Descargar {file}</a>
      </figcaption>
    </figure>
  );
}

/** Los vértices de una pose, listos para pegar en points="…": «20.5,4.5  24,5.5 …». */
export function Vertices({ pose }: { pose: FigurePose }) {
  return <code>{ENVELOPE[pose].map(([x, y]) => `${x},${y}`).join("  ")}</code>;
}

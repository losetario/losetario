// La loseta con el lugar de cada ficha marcado.
//
// Cada ancla (anchorOf) se marca con una figura abstracta, dibujada dentro de
// la caja que da la librería (figureBox): un rombo si va de pie, un disco
// aplastado si va acostada (el granjero). No es un meeple: es la forma más
// simple que cabe en la envolvente.
//
//   ┌──────────┐
//   │    ◆     │   C2  caballero, de pie
//   │ ─────────│   R1  ladrón, de pie
//   │  ▬    ▬  │   F3, F4  granjeros, acostados
//   └──────────┘
//
//   <Spots id="D" />                         todas las anclas
//   <Spots id="D" turn={90} only={["C2"]} />  solo una
//   <Spots id="D" names="text" />            con la etiqueta sobre cada figura
import { anchorOf, detailFor, figureBox, layoutOf, poseOf, TileArt, tileById, type TileId, type Turn } from "losetario";
import { describeTile, type Lang } from "../lib/describe";
import { uid as nextUid } from "../lib/uid";
import { themeClass, type TileTheme } from "./Tile";

export type SpotsProps = {
  id: TileId;
  turn?: Turn;
  size?: number;
  /** Solo estas etiquetas («C2», «F3»…). Sin él, todas las que tienen ancla. */
  only?: readonly string[];
  /** «text» escribe la etiqueta junto a cada figura. */
  names?: "none" | "text";
  /** Nombre accesible; «auto» lo arma describeTile y agrega las etiquetas. */
  label?: string;
  lang?: Lang;
  theme?: TileTheme;
};

/** Las etiquetas de la loseta girada que tienen ancla, en orden de lectura. */
export function spotLabels(id: TileId, turn: Turn): string[] {
  const seen = [...new Set(layoutOf(id, turn).flat())];
  return seen.filter((label) => anchorOf(id, turn, label) !== null);
}

function figurePath(box: { x: number; y: number; width: number; height: number }, lying: boolean): string {
  const { x, y, width: w, height: hgt } = box;
  const cx = x + w / 2;
  const cy = y + hgt / 2;
  if (!lying) return `M${cx} ${y}L${x + w} ${cy}L${cx} ${y + hgt}L${x} ${cy}Z`;
  // Acostada: un disco aplastado, del ancho de la caja y un tercio de su alto.
  const rx = w / 2;
  const ry = hgt / 3;
  return `M${x} ${cy}A${rx} ${ry} 0 1 0 ${x + w} ${cy}A${rx} ${ry} 0 1 0 ${x} ${cy}Z`;
}

export default function Spots({ id, turn = 0, size = 240, only, names = "none", label, lang = "es", theme }: SpotsProps) {
  const labels = (only ?? spotLabels(id, turn)).filter((l) => anchorOf(id, turn, l) !== null);
  const t = tileById(id);
  const name =
    label === "auto"
      ? `${describeTile(t, turn, lang)}. ${lang === "es" ? "Anclas" : "Anchors"}: ${labels.join(", ")}`
      : label;
  const base = nextUid(`s${id}`);
  const svg = (
    <svg
      viewBox="-4 -4 112 112"
      width={size}
      height={size}
      className="tile-glyph lamina-anclas"
      role={name ? "img" : undefined}
      aria-label={name || undefined}
      aria-hidden={name ? undefined : "true"}
    >
      <TileArt t={t} turn={turn} uid={base} detail={detailFor((size * 100) / 112)} />
      {labels.map((l) => {
        const anchor = anchorOf(id, turn, l)!;
        const pose = poseOf(l);
        const box = figureBox(anchor, pose);
        return (
          <g key={l} data-label={l}>
            <path className="lamina-ficha" d={figurePath(box, pose === "lying")} />
            {names === "text" ? (
              <text className="lamina-ancla-texto" x={box.x + box.width / 2} y={box.y + box.height / 2}>
                {l}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
  return theme ? <span className={themeClass(theme)}>{svg}</span> : svg;
}

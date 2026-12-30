// Una figura con varias losetas y su leyenda.
//
// Las losetas de adentro son decorativas (aria-hidden): quien no ve la
// imagen recibe la leyenda, que es la que dice qué se muestra. Así no hay
// cuatro imágenes con nombre para una misma idea.
//
//   <TileFigure
//     caption="La D en sus cuatro giros."
//     items={[{ id: "D", note: "0°" }, { id: "D", turn: 90, note: "90°" }]}
//   />
//
// Con `heading`, la leyenda se ve como un rótulo corto en Fraunces («Sus
// cuatro giros») y `caption` queda solo para el lector de pantalla, porque
// lo que dice ya está en las notas bajo cada loseta.
import { TileSvg, tileById, type TileDetail, type TileHouses, type TileId, type Turn } from "losetario";
import type { ReactNode } from "react";
import { uid as nextUid } from "../lib/uid";
import { themeClass, type TileTheme } from "./Tile";

export type FigureItem = {
  id: TileId;
  turn?: Turn;
  detail?: TileDetail;
  houses?: TileHouses;
  theme?: TileTheme;
  /** Una nota corta bajo la loseta, en Geist Mono: «90°», «micro», «36 px». */
  note?: string;
  /** Tamaño propio; si no, el de la figura. */
  size?: number;
};

export type TileFigureProps = {
  caption: ReactNode;
  /** Un rótulo corto, en palabras (va en Fraunces: nada de identificadores). */
  heading?: string;
  items: readonly FigureItem[];
  size?: number;
};

export default function TileFigure({ caption, heading, items, size = 96 }: TileFigureProps) {
  return (
    <figure className="lamina-figura">
      <div className="lamina-figura-items">
        {items.map((item, i) => (
          <div className={["lamina-figura-item", themeClass(item.theme)].filter(Boolean).join(" ")} key={i}>
            <TileSvg t={tileById(item.id)} turn={item.turn ?? 0} size={item.size ?? size} uid={nextUid(`f${item.id}`)} detail={item.detail} houses={item.houses} />
            {item.note ? <span className="lamina-figura-nota" aria-hidden="true">{item.note}</span> : null}
          </div>
        ))}
      </div>
      {heading ? (
        <figcaption>
          <span className="lamina-rotulo">{heading}</span>
          <span className="sr-only">: {caption}</span>
        </figcaption>
      ) : (
        <figcaption>{caption}</figcaption>
      )}
    </figure>
  );
}

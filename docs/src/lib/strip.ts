// La franja: varias losetas unidas en un solo <svg>, lado contra lado, como
// sobre la mesa. La usan el componente TileStrip y el build (la franja del
// README y la imagen social), así que se arma sin JSX.
//
//   viewBox  -4 -4 (100·n + 8) 112      el mismo margen de 4 que TileSvg
//            ┌────┬────┬────┐
//            │ 0  │ 1  │ 2  │           cada loseta en su casilla de 100
//            └────┴────┴────┘
import { createElement as h, type ReactElement } from "react";
import { detailFor, TileArt, tileById, type TileDetail, type TileId, type Turn } from "losetario";

export type StripTile = { id: TileId; turn?: Turn };

export type StripProps = {
  tiles: readonly StripTile[];
  /** Base de los uid: cada loseta lleva `${uid}-${i}`. Única en la página. */
  uid: string;
  /** Alto en píxeles de la franja entera (margen incluido). */
  height?: number;
  /** Con nombre es una imagen (role="img"); sin él, decorativa. */
  label?: string;
  detail?: TileDetail;
};

/** Seis losetas con un camino que entra por la izquierda y sale por la derecha. */
export const ROAD_STRIP: readonly StripTile[] = [
  { id: "D", turn: 0 },
  { id: "U", turn: 90 },
  { id: "W", turn: 180 },
  { id: "D", turn: 180 },
  { id: "X", turn: 0 },
  { id: "L", turn: 0 },
];

export function stripElement({ tiles, uid, height = 112, label, detail }: StripProps): ReactElement {
  const inner = tiles.length * 100;
  const width = Math.round((height * (inner + 8)) / 112);
  const tilePx = (height * 100) / 112;
  const named = Boolean(label);
  return h(
    "svg",
    {
      viewBox: `-4 -4 ${inner + 8} 112`,
      width,
      height,
      className: "tile-glyph tile-strip",
      role: named ? "img" : undefined,
      "aria-label": named ? label : undefined,
      "aria-hidden": named ? undefined : "true",
    },
    tiles.map((t, i) =>
      h(
        "g",
        { key: i, transform: `translate(${i * 100} 0)` },
        h(TileArt, { t: tileById(t.id), turn: t.turn ?? 0, uid: `${uid}-${i}`, detail: detail ?? detailFor(tilePx) }),
      ),
    ),
  );
}

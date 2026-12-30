// Una fila de losetas unidas, lado contra lado, en un solo <svg>.
//
//   <TileStrip />                                   la franja del Inicio (camino continuo)
//   <TileStrip tiles={[{ id: "D" }, { id: "U", turn: 90 }]} label="…" />
//   <TileStrip wide />                              a todo el ancho de la columna
import { stripElement, ROAD_STRIP, type StripTile } from "../lib/strip";
import { uid as nextUid } from "../lib/uid";
import { themeClass, type TileTheme } from "./Tile";
import type { TileDetail } from "losetario";

export type TileStripProps = {
  tiles?: readonly StripTile[];
  /** Alto en píxeles. El ancho se ajusta a la columna en pantallas chicas. */
  height?: number;
  label?: string;
  detail?: TileDetail;
  theme?: TileTheme;
  /** A todo el ancho de la columna (el Inicio). Sin él, a lo más su ancho natural. */
  wide?: boolean;
};

export default function TileStrip({ tiles = ROAD_STRIP, height = 112, label, detail, theme, wide = false }: TileStripProps) {
  const svg = stripElement({ tiles, uid: nextUid("tira"), height, label, detail });
  return <span className={["lamina-tira", wide ? "lamina-tira-ancha" : null, themeClass(theme)].filter(Boolean).join(" ")}>{svg}</span>;
}

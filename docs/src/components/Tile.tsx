// Una loseta, dibujada en el build (sin JavaScript en el cliente).
//
//   <Tile id="D" />                                  decorativa, sigue el tema del sitio
//   <Tile id="D" turn={90} size={160} label="…" />   con nombre: role="img"
//   <Tile id="D" theme="night" />                    de noche, sea cual sea el tema
//
// Con label="auto" el nombre lo escribe describeTile, en su giro.
import { TileSvg, tileById, type TileDetail, type TileHouses, type TileId, type Turn } from "losetario";
import { describeTile, type Lang } from "../lib/describe";
import { uid as nextUid } from "../lib/uid";

export type TileTheme = "day" | "night";

export type TileProps = {
  id: TileId;
  turn?: Turn;
  /** Lado en píxeles, margen de la sombra incluido (como en TileSvg). Por defecto, 96. */
  size?: number;
  detail?: TileDetail;
  houses?: TileHouses;
  /** El nombre accesible. «auto» lo arma describeTile; sin label, la loseta es decorativa. */
  label?: string;
  /** Idioma del nombre automático. */
  lang?: Lang;
  /** Fija el tema de la loseta; sin él, sigue el del sitio. */
  theme?: TileTheme;
  /** Si no viene, se pide uno nuevo a uid(). */
  uid?: string;
};

export function themeClass(theme?: TileTheme): string | undefined {
  return theme ? `tile-theme-${theme}` : undefined;
}

export default function Tile({ id, turn = 0, size = 96, detail, houses, label, lang = "es", theme, uid }: TileProps) {
  const t = tileById(id);
  const name = label === "auto" ? describeTile(t, turn, lang) : label;
  const svg = <TileSvg t={t} turn={turn} size={size} uid={uid ?? nextUid(`t${id}`)} label={name} detail={detail} houses={houses} />;
  return theme ? <span className={themeClass(theme)}>{svg}</span> : svg;
}

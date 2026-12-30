// Los .svg que se descargan desde cada ficha de la Galería: 24 losetas, de
// día y de noche. Se dibujan en el build, con los colores escritos
// (inlineColors) y con xmlns, así abren solos como archivo.
//
//   /gallery/d/losetario-d-day.svg     /gallery/d/losetario-d-night.svg
import type { APIRoute, GetStaticPaths } from "astro";
import { BASE_TILES, type TileId } from "losetario";
import { downloadName, downloadSvg, slugOf, type SheetTheme } from "../../../components/gallery/gallery";

const THEMES: readonly SheetTheme[] = ["day", "night"];

export const getStaticPaths = (() =>
  BASE_TILES.flatMap((t) =>
    THEMES.map((theme) => ({
      params: { tile: slugOf(t.id), name: downloadName(t.id, theme) },
      props: { id: t.id, theme },
    })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { id, theme } = props as { id: TileId; theme: SheetTheme };
  return new Response(downloadSvg(id, theme), { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
};

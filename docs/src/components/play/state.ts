// El estado del área de pruebas, y cómo viaja en la URL.
//
//   ?t=D&turn=90&detail=mini&houses=village&palette=night
//
// Lo que vale lo de fábrica no se escribe: sin nada en la URL, la página
// abre con la D, sin girar, completa, con las casas que dice el detalle y de
// día. Un valor que no se entiende («t=Z», «turn=45») se ignora y queda el de
// fábrica: un enlace viejo o mal copiado nunca rompe la página.
//
// Todo aquí es puro (sin window ni React), así se prueba en docs/test.
import { isTileId, type TileDetail, type TileHouses, type TileId, type Turn } from "losetario";

export type Palette = "day" | "night";

export type PlayState = {
  id: TileId;
  turn: Turn;
  detail: TileDetail;
  /** Sin valor: las casas que dice el detalle. */
  houses: TileHouses | undefined;
  palette: Palette;
};

export const DEFAULT_STATE: PlayState = { id: "D", turn: 0, detail: "full", houses: undefined, palette: "day" };

export const TURN_VALUES: readonly Turn[] = [0, 90, 180, 270];
export const DETAIL_VALUES: readonly TileDetail[] = ["full", "mini", "micro"];
export const HOUSES_VALUES: readonly TileHouses[] = ["town", "village"];
export const PALETTE_VALUES: readonly Palette[] = ["day", "night"];

/** El lado de la loseta grande, en px. El mismo número va en el JSX. */
export const STAGE_SIZE = 320;

const pick = <T extends string | number>(values: readonly T[], raw: string | null): T | undefined =>
  values.find((v) => String(v) === raw);

/** Lee el estado desde un query string («?t=D&turn=90» o sin el «?»). */
export function readState(search: string): PlayState {
  const q = new URLSearchParams(search);
  const t = q.get("t")?.toUpperCase();
  return {
    id: t && isTileId(t) ? t : DEFAULT_STATE.id,
    turn: pick(TURN_VALUES, q.get("turn")) ?? DEFAULT_STATE.turn,
    detail: pick(DETAIL_VALUES, q.get("detail")) ?? DEFAULT_STATE.detail,
    houses: pick(HOUSES_VALUES, q.get("houses")),
    palette: pick(PALETTE_VALUES, q.get("palette")) ?? DEFAULT_STATE.palette,
  };
}

/** El query string del estado, sin «?». Vacío si todo vale lo de fábrica. */
export function writeState(s: PlayState): string {
  const q = new URLSearchParams();
  if (s.id !== DEFAULT_STATE.id) q.set("t", s.id);
  if (s.turn !== DEFAULT_STATE.turn) q.set("turn", String(s.turn));
  if (s.detail !== DEFAULT_STATE.detail) q.set("detail", s.detail);
  if (s.houses) q.set("houses", s.houses);
  if (s.palette !== DEFAULT_STATE.palette) q.set("palette", s.palette);
  return q.toString();
}

/** El giro siguiente, en sentido horario. */
export const nextTurn = (turn: Turn): Turn => (((turn + 90) % 360) as Turn);

/**
 * Cuántos grados recorre la loseta al pasar de un giro a otro, por el camino
 * corto: de 0 a 90 son 90, de 0 a 270 son -90, de 0 a 180 son 180.
 */
export function turnDelta(from: Turn, to: Turn): number {
  const d = (((to - from) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

/**
 * El JSX que dibuja la loseta tal como se ve, listo para copiar. Lleva sus
 * colores, su uid y su nombre: funciona pegado tal cual en un componente.
 * En inglés la función se llama Tile; el uid y lo demás no cambian.
 */
export function jsxFor(s: PlayState, label: string, lang: "es" | "en" = "es"): string {
  const colors = s.palette === "night" ? "NIGHT" : "DAY";
  const props = [
    `t={tileById("${s.id}")}`,
    ...(s.turn !== 0 ? [`turn={${s.turn}}`] : []),
    `uid="loseta-${s.id.toLowerCase()}"`,
    `size={${STAGE_SIZE}}`,
    `detail="${s.detail}"`,
    ...(s.houses ? [`houses="${s.houses}"`] : []),
    `label=${JSON.stringify(label)}`,
  ];
  return [
    `import { TileSvg, tileById, cssVariables, ${colors} } from "losetario";`,
    ``,
    `export default function ${lang === "en" ? "Tile" : "Loseta"}() {`,
    `  return (`,
    `    <>`,
    `      <style>{\`.tile-glyph { \${cssVariables(${colors})} }\`}</style>`,
    `      <TileSvg`,
    ...props.map((p) => `        ${p}`),
    `      />`,
    `    </>`,
    `  );`,
    `}`,
    ``,
  ].join("\n");
}

// La cuenta de la paleta 0.4: de dónde sale cada tono de palette.ts.
//
// No sale por ninguna puerta del paquete. La usa palette.test.ts para exigir
// que DAY y NIGHT sean, tono por tono, lo que da esta regla, y la bitácora del
// color (docs/bitacora-0.4.md, sección «color») la cuenta en palabras.
//
//   tonos de 0.1 ──▶ mover solo la claridad (HSL), de a 1 punto ──▶ el primer
//   (b272306d)       paso que cumple los criterios de contraste      paso gana
//
// Si un tono cumple en los dos sentidos (aclarar y oscurecer), se arma la
// paleta entera con cada uno y gana la que mueve menos tonos de 0.1; a
// igualdad, la que deja menos tonos pegados al blanco o al negro (un conteo,
// no un sí o no); a igualdad, la que suma menos puntos (etapa color-2; ver
// compareScores y solve más abajo).
//
// Sin dependencias: la conversión de color y el contraste WCAG están aquí.

/** Un color sRGB en canales de 0 a 255 (pueden traer decimales si salen de una mezcla). */
export type Rgb = readonly [number, number, number];

// ── Conversión ────────────────────────────────────────────────────────────

export function hexToRgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`No es un #rrggbb: ${hex}`);
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

export function rgbToHex(rgb: Rgb): string {
  return "#" + rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");
}

/** HSL con H en grados y S, L de 0 a 100, sin redondear. */
export function rgbToHsl(rgb: Rgb): [number, number, number] {
  const [r, g, b] = rgb.map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s * 100, l * 100];
}

export function hslToRgb([h, s, l]: readonly [number, number, number]): Rgb {
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lig - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/** La claridad HSL (0 a 100) de un hex. */
export const lightness = (hex: string): number => rgbToHsl(hexToRgb(hex))[2];

/**
 * El mismo tono con la claridad corrida `points` puntos. Matiz y saturación no
 * cambian; la claridad queda entre 0 y 100. Lo único que se redondea es el hex.
 */
export function shiftLightness(hex: string, points: number): string {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb([h, s, Math.min(100, Math.max(0, l + points))]));
}

// ── Contraste ─────────────────────────────────────────────────────────────

/** Lee #rrggbb o rgba(r, g, b, a). */
export function parseColor(color: string): { rgb: Rgb; alpha: number } {
  if (color.startsWith("#")) return { rgb: hexToRgb(color), alpha: 1 };
  const m = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(color);
  if (!m) throw new Error(`Color que no se entiende: ${color}`);
  return { rgb: [+m[1], +m[2], +m[3]], alpha: +m[4] };
}

/** Un color (quizá translúcido) pintado encima de uno opaco, como lo mezcla el navegador. */
export function over(top: string, bottom: string): Rgb {
  const { rgb, alpha } = parseColor(top);
  const base = hexToRgb(bottom);
  return [0, 1, 2].map((i) => rgb[i] * alpha + base[i] * (1 - alpha)) as unknown as Rgb;
}

/** Luminancia relativa de WCAG 2. */
export function luminance(color: string | Rgb): number {
  const rgb = typeof color === "string" ? parseColor(color).rgb : color;
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores opacos: de 1 (iguales) a 21 (negro y blanco). */
export function contrast(a: string | Rgb, b: string | Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ── Los tonos de 0.1 ──────────────────────────────────────────────────────
//
// Copiados de `git show b272306d:packages/tiles/src/palette.ts`. Son la base:
// lo único de donde se permite partir. `--tg-gold` ya no está en la paleta
// (0.2 lo sacó), pero es nuestro (de 0.1) y de él sale la paja.

export const V01_DAY = {
  "--tg-grass": "#93b74d",
  "--tg-tuft": "#4b7a2d",
  "--tg-leaf": "#6f9f3c",
  "--tg-city": "#dfc088",
  "--tg-stone": "#f7eed8",
  "--tg-wall": "#b59a6c",
  "--tg-shield": "#1d4fa3",
  "--tg-gold": "#f7d987",
  "--tg-road": "#f8edd0",
  "--tg-road-edge": "#7a5c32",
  "--tg-edge": "#4a3519",
  "--tg-frame": "rgba(58, 44, 20, 0.7)",
  "--tg-depth": "rgba(40, 28, 10, 0.45)",
  "--tg-building": "#f1dfb8",
  "--tg-roof": "#c9572f",
} as const;

export const V01_NIGHT: Readonly<Record<keyof typeof V01_DAY, string>> = {
  "--tg-grass": "#6c8a3a",
  "--tg-tuft": "#365a20",
  "--tg-leaf": "#52782d",
  "--tg-city": "#b89a66",
  "--tg-stone": "#d8ccae",
  "--tg-wall": "#937d57",
  "--tg-shield": "#24559f",
  "--tg-gold": "#e0c06a",
  "--tg-road": "#e0d4b2",
  "--tg-road-edge": "#4d3a1d",
  "--tg-edge": "#21180b",
  "--tg-frame": "rgba(14, 10, 4, 0.8)",
  "--tg-depth": "rgba(0, 0, 0, 0.55)",
  "--tg-building": "#cbb88e",
  "--tg-roof": "#a84826",
};

type V01Key = keyof typeof V01_DAY;

/** Base nuestra (brief §5): se copian tal cual de 0.1, de día y de noche. */
export const BASE = ["--tg-grass", "--tg-tuft", "--tg-leaf", "--tg-edge", "--tg-shield", "--tg-frame", "--tg-depth"] as const;

// ── La regla ──────────────────────────────────────────────────────────────

/** Paso de derivado: el doble de los 2 puntos que esta etapa llama «casi igual». */
export const DERIVED_STEP = 4;

/**
 * Cuánto baja la claridad de día a noche en 0.1: la mediana de los 13 pares
 * con hex, redondeada al entero. Sale de 0.1, no de 0.2.
 */
export function nightDrop(): number {
  const drops = (Object.keys(V01_DAY) as V01Key[])
    .filter((k) => V01_DAY[k].startsWith("#"))
    .map((k) => lightness(V01_DAY[k]) - lightness(V01_NIGHT[k]))
    .sort((a, b) => a - b);
  return Math.round(drops[(drops.length - 1) / 2]);
}

/**
 * La sombra: la tinta, translúcida. Alfa es el menor múltiplo de 0,05 que baja
 * al menos DERIVED_STEP puntos la claridad del muro de casa.
 */
export function shadeFor(ink: string, building: string): string {
  const [r, g, b] = hexToRgb(ink);
  const target = lightness(building) - DERIVED_STEP;
  for (let i = 1; i < 20; i++) {
    const shade = `rgba(${r}, ${g}, ${b}, ${Math.round(i * 5) / 100})`;
    if (rgbToHsl(over(shade, building))[2] <= target) return shade;
  }
  // Un muro casi tan oscuro como la tinta: la sombra es la tinta entera. Solo
  // pasa mientras se buscan pasos; un muro así no cumple la tinta y no queda.
  return `rgba(${r}, ${g}, ${b}, 1)`;
}

export type Mode = "day" | "night";
type Palette = Record<string, string>;

/** Los tonos que se rehacen, en el orden en que se resuelven. */
export const SOLVED = ["--tg-city", "--tg-road", "--tg-building", "--tg-stone", "--tg-wall", "--tg-roof", "--tg-slate", "--tg-straw", "--tg-road-edge"] as const;
type Solved = (typeof SOLVED)[number];

/** Lo que la tinta contornea, y lo que la sombra cubre dentro de esas figuras (ver la bitácora). */
export const INKED = ["--tg-wall", "--tg-stone", "--tg-building", "--tg-roof", "--tg-straw", "--tg-slate", "--tg-tuft", "--tg-leaf"] as const;
export const SHADED = ["--tg-building", "--tg-roof", "--tg-stone", "--tg-slate", "--tg-wall"] as const;

/**
 * Los umbrales de contraste.
 *
 * Rellenos vecinos (pasto, ciudad, camino, muro de casa): 1,3 de día y de
 * noche. El brief (§5) pedía 1,5 de día y 1,3 de noche, y con 1,5 la ciudad
 * bajaba 27 puntos, a un ocre oscuro. Quien dirige lo dejó en un solo umbral
 * al comparar el dibujo con las losetas originales (etapa ajustes-color, con
 * el resultado a la vista): el brief ya da por legible 1,3 de noche, lo que
 * basta de noche basta de día, y entre pasto y ciudad corre además la muralla
 * con su tinta. Antes 1,5 / 1,3; ahora 1,3 / 1,3.
 *
 * La tinta: 3, no los 4,5 del brief. Lo decidió quien dirige al ver la lámina
 * (etapa color-2): 4,5 es el umbral de WCAG para texto, y un contorno es un
 * objeto gráfico, para el que WCAG (1.4.11) pide 3:1.
 */
export const MIN = {
  pair: { day: 1.3, night: 1.3 },
  ink: { day: 3, night: 3 },
} as const;

/** La forma de MIN, para poder rehacer la cuenta con otros umbrales (lo usan las pruebas). */
export type Thresholds = { pair: Readonly<Record<Mode, number>>; ink: Readonly<Record<Mode, number>> };

/**
 * Los umbrales de la etapa color-2 (1,5 de día entre áreas), guardados solo
 * para que las pruebas rehagan aquella cuenta y fijen sus números como
 * «antes». La paleta no los usa.
 */
export const MIN_COLOR_2: Thresholds = { pair: { day: 1.5, night: 1.3 }, ink: MIN.ink };

export type Criterion = {
  id: string;
  /** El tono que se mueve si no se cumple; "base" si los dos son base nuestra. */
  mover: Solved | "base";
  min: Record<Mode, number>;
  /** Prioridad: más bajo, más importante (brief §5: gana pasto y ciudad). */
  rank: number;
  value: (p: Palette) => number;
};

const pair = (min: Thresholds, id: string, a: string, b: string, mover: Solved, rank: number): Criterion => ({
  id,
  mover,
  rank,
  min: min.pair,
  value: (p) => contrast(p[a], p[b]),
});

/** Los criterios con unos umbrales dados. Los de la paleta son CRITERIA, con MIN. */
export const criteriaFor = (min: Thresholds): readonly Criterion[] => [
  pair(min, "C1 pasto/ciudad", "--tg-grass", "--tg-city", "--tg-city", 0),
  pair(min, "C2 ciudad/camino", "--tg-city", "--tg-road", "--tg-road", 1),
  pair(min, "C3 ciudad/muro de casa", "--tg-city", "--tg-building", "--tg-building", 1),
  pair(min, "C4 pasto/camino", "--tg-grass", "--tg-road", "--tg-road", 1),
  ...INKED.map(
    (fill): Criterion => ({
      id: `T tinta/${fill.slice(5)}`,
      mover: fill === "--tg-tuft" || fill === "--tg-leaf" ? "base" : fill,
      rank: 2,
      min: min.ink,
      value: (p) => contrast(p["--tg-edge"], p[fill]),
    }),
  ),
  ...SHADED.map(
    (fill): Criterion => ({
      id: `T tinta/sombra sobre ${fill.slice(5)}`,
      mover: fill,
      rank: 2,
      min: min.ink,
      value: (p) => contrast(p["--tg-edge"], over(p["--tg-shade"], p[fill])),
    }),
  ),
];

export const CRITERIA: readonly Criterion[] = criteriaFor(MIN);

/** Lo que no se resuelve: la base y los derivados que solo dependen de su base. */
function complete(values: Record<Solved, string>, mode: Mode): Palette {
  const v01 = mode === "day" ? V01_DAY : V01_NIGHT;
  const p: Palette = { ...values };
  for (const key of BASE) p[key] = v01[key];
  p["--tg-grass-deep"] = shiftLightness(v01["--tg-grass"], -DERIVED_STEP);
  p["--tg-grass-lit"] = shiftLightness(v01["--tg-grass"], DERIVED_STEP);
  p["--tg-city-deep"] = shiftLightness(values["--tg-city"], -DERIVED_STEP);
  p["--tg-shade"] = shadeFor(v01["--tg-edge"], values["--tg-building"]);
  return p;
}

export type Exception = { id: string; mode: Mode; value: number; min: number };

/** Lo que se mira de una paleta entera para elegir entre dos sentidos (regla de color-2). */
export type Score = {
  /** Cuántos tonos rehechos se movieron de su partida (1.º: menos gana). */
  moved: number;
  /** Cuántos tonos rehechos quedaron a menos de 2 puntos de L del blanco o del negro (2.º: menos gana). */
  nearEdge: number;
  /** Suma de |k| (3.º: menos gana). */
  points: number;
};

/** Un tono que cumplía en los dos sentidos, con la paleta entera que arma cada uno. */
export type Fork = { tone: Solved; mode: Mode; options: { k: number; score: Score }[]; chosen: number };

export type Solution = {
  /** El tono de partida de cada uno (0.1, o la regla de noche). */
  start: Record<Solved, string>;
  /** Cuántos puntos se movió cada uno desde su partida. */
  steps: Record<Solved, number>;
  palette: Palette;
  exceptions: Exception[];
  score: Score;
  /** Dónde hubo que elegir entre los dos sentidos. */
  forks: Fork[];
};

const passes = (c: Criterion, p: Palette, mode: Mode) => c.value(p) >= c.min[mode] - 1e-9;

/** «A menos de 2 puntos del blanco o del negro»: ahí el hex redondeado pierde el matiz. */
export const EDGE_MARGIN = 2;

/** Los tonos rehechos (los que se resuelven y la tierra) que quedan pegados al blanco o al negro. */
export function nearEdge(p: Palette): number {
  return [...SOLVED, "--tg-city-deep"].filter((key) => {
    const l = lightness(p[key]);
    return l > 100 - EDGE_MARGIN || l < EDGE_MARGIN;
  }).length;
}

export function scoreOf(steps: Record<Solved, number>, p: Palette): Score {
  const ks = SOLVED.map((t) => steps[t]);
  return { moved: ks.filter((k) => k !== 0).length, nearEdge: nearEdge(p), points: ks.reduce((sum, k) => sum + Math.abs(k), 0) };
}

/** Negativo si gana `a`: 1.º menos tonos movidos, 2.º menos pegados al borde, 3.º menos puntos. */
export const compareScores = (a: Score, b: Score): number => a.moved - b.moved || a.nearEdge - b.nearEdge || a.points - b.points;

/**
 * Los pasos posibles para un tono, con lo demás como está: el primer k que
 * cumple en cada sentido. Si no cumple en ninguno, se sueltan criterios desde
 * el de menos prioridad (punto 5) y se vuelve a buscar.
 */
function stepsFor(tone: Solved, base: string, values: Record<Solved, string>, mode: Mode, criteria: readonly Criterion[]): { k: number; dropped: Exception[] }[] {
  const l0 = lightness(base);
  const at = (k: number) => complete({ ...values, [tone]: shiftLightness(base, k) }, mode);
  const all = criteria.filter((c) => c.mover === tone).sort((a, b) => a.rank - b.rank);
  for (let keep = all.length; keep >= 0; keep--) {
    const kept = all.slice(0, keep);
    const ok = (k: number) => kept.every((c) => passes(c, at(k), mode));
    const droppedAt = (k: number) => all.slice(keep).map((c) => ({ id: c.id, mode, value: c.value(at(k)), min: c.min[mode] }));
    if (ok(0)) return [{ k: 0, dropped: droppedAt(0) }];
    // Los dos sentidos. Primero el que acerca al primer criterio que falla:
    // solo importa para el desempate final, cuando las tres preguntas empatan.
    const failing = kept.find((c) => !passes(c, at(0), mode))!;
    const first = failing.value(at(1)) > failing.value(at(-1)) ? 1 : -1;
    const found: { k: number; dropped: Exception[] }[] = [];
    for (const sign of [first, -first]) {
      for (let k = sign; sign > 0 ? l0 + k <= 100 : l0 + k >= 0; k += sign) {
        if (ok(k)) {
          found.push({ k, dropped: droppedAt(k) });
          break;
        }
      }
    }
    if (found.length > 0) return found;
  }
  /* c8 ignore next */
  throw new Error(`Sin salida para ${tone}`);
}

// Cada tono, en orden, contra los valores que ya tienen los anteriores. Si uno
// cumple en los dos sentidos, la cuenta se abre en dos y cada rama sigue con
// los tonos que faltan; al final se comparan las paletas enteras.
//
//   ciudad ──┬── −27 ──▶ camino, muro, … ──▶ paleta A ─┐
//            └──  +7 ──▶ camino, muro, … ──▶ paleta B ─┴─▶ gana la que mueve
//                                                          menos tonos de 0.1
//
// (El dibujo es el de la etapa color-2, con 1,5 de día entre áreas. Con el
// umbral único de 1,3 la ciudad de 0.1 ya cumple sin moverse y hoy ningún tono
// tiene que elegir sentido; la regla sigue aquí para cuando alguno lo necesite.)
function solve(start: Record<Solved, string>, mode: Mode, criteria: readonly Criterion[]): Solution {
  const branch = (i: number, values: Record<Solved, string>, steps: Record<Solved, number>, dropped: Exception[]): Solution => {
    if (i === SOLVED.length) {
      const palette = complete(values, mode);
      // Punto 6: lo que solo podría arreglar la base queda anotado, con su número
      const baseOnly = criteria.filter((c) => c.mover === "base" && !passes(c, palette, mode)).map((c) => ({ id: c.id, mode, value: c.value(palette), min: c.min[mode] }));
      return { start, steps, palette, exceptions: [...dropped, ...baseOnly], score: scoreOf(steps, palette), forks: [] };
    }
    const tone = SOLVED[i];
    const options = stepsFor(tone, start[tone], values, mode, criteria);
    const results = options.map(({ k, dropped: more }) =>
      branch(i + 1, { ...values, [tone]: shiftLightness(start[tone], k) }, { ...steps, [tone]: k }, [...dropped, ...more]),
    );
    // Gana la mejor; a empate total, la primera (el sentido que acerca)
    let best = 0;
    for (let j = 1; j < results.length; j++) if (compareScores(results[j].score, results[best].score) < 0) best = j;
    if (options.length < 2) return results[best];
    const fork: Fork = { tone, mode, options: options.map((o, j) => ({ k: o.k, score: results[j].score })), chosen: options[best].k };
    return { ...results[best], forks: [fork, ...results[best].forks] };
  };
  return branch(0, { ...start }, Object.fromEntries(SOLVED.map((t) => [t, 0])) as Record<Solved, number>, []);
}

const solvedFrom = (pick: (tone: Solved) => string) => Object.fromEntries(SOLVED.map((t) => [t, pick(t)])) as Record<Solved, string>;

/**
 * Las dos paletas, de día y de noche, enteras, con la cuenta de cada tono. Con
 * los umbrales de MIN es la paleta de palette.ts; con otros (MIN_COLOR_2) es
 * solo para comparar.
 */
export function rebuildPalette(min: Thresholds = MIN): { day: Solution; night: Solution; nightDrop: number } {
  const criteria = criteriaFor(min);
  // De día: cada tono parte de 0.1; la pizarra, del azul del escudo; la paja, del oro
  const dayStart = solvedFrom((t) => (t === "--tg-slate" ? V01_DAY["--tg-shield"] : t === "--tg-straw" ? V01_DAY["--tg-gold"] : V01_DAY[t]));
  const day = solve(dayStart, "day", criteria);

  // De noche: si de día no se movió, su noche de 0.1; si se movió, día nuevo − N.
  // Los derivados, su fórmula sobre la base de noche, con el k de día.
  //
  // «Día nuevo − N» se cuenta sobre la claridad sin redondear (L₀ + k − N desde
  // el tono de 0.1), no sobre el hex del día: cerca del blanco el hex redondeado
  // ya no guarda el matiz, y bajarle la claridad lo llevaba a otro color
  // (#fefefc − 11 daba #f0f0d2, un verdoso, desde un muro de casa ocre).
  const drop = nightDrop();
  const nightStart = solvedFrom((t) => {
    if (t === "--tg-slate") return shiftLightness(V01_NIGHT["--tg-shield"], day.steps[t]);
    if (t === "--tg-straw") return shiftLightness(V01_NIGHT["--tg-gold"], day.steps[t]);
    return day.steps[t] === 0 ? V01_NIGHT[t] : shiftLightness(dayStart[t], day.steps[t] - drop);
  });
  const night = solve(nightStart, "night", criteria);
  return { day, night, nightDrop: drop };
}

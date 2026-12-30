// La tabla de las variables de color, armada desde la paleta de la librería.
//
// Nada de esta tabla está escrito a mano: los nombres salen de las llaves de
// DAY, los valores de DAY y NIGHT, y la última columna de dibujar las 24
// losetas con detalle completo y contar en cuántas aparece cada variable.
//
//   ┌──────────────┬───────────────┬───────────────┬────────┐
//   │ --tg-grass   │ ▇ #93b74d     │ ▇ #6c8a3a     │ 24     │
//   │ variable     │ día           │ noche         │ losetas│
//   └──────────────┴───────────────┴───────────────┴────────┘
//
// La muestra es un dibujo decorativo (aria-hidden): el valor va escrito al
// lado. Bajo cada muestra hay dos fondos, claro y oscuro, para que se vean
// también los colores con transparencia (rgba).
import { BASE_TILES, DAY, NIGHT, TileArt, type TileColor } from "losetario";
import { renderToStaticMarkup } from "react-dom/server";

export type ColorTableLang = "es" | "en";

const WORDS = {
  es: {
    caption: "Las variables de color, con su valor de día (DAY) y de noche (NIGHT).",
    name: "Variable",
    day: "De día",
    night: "De noche",
    used: "Losetas que la usan",
  },
  en: {
    caption: "The colour variables, with their day (DAY) and night (NIGHT) values.",
    name: "Variable",
    day: "Day",
    night: "Night",
    used: "Tiles that use it",
  },
} as const;

/** En cuántas de las 24 losetas (sin girar, detalle completo) aparece cada variable. */
export function usage(): Record<TileColor, number> {
  const count = Object.fromEntries(Object.keys(DAY).map((name) => [name, 0])) as Record<TileColor, number>;
  BASE_TILES.forEach((t, index) => {
    const svg = renderToStaticMarkup(
      <svg>
        <TileArt t={t} uid={`tabla-colores-${index}`} detail="full" />
      </svg>,
    );
    for (const name of Object.keys(count) as TileColor[]) if (svg.includes(`var(${name})`)) count[name] += 1;
  });
  return count;
}

// Se cuenta una sola vez, al cargar el módulo, y no dentro de cada render.
const USED = usage();

function Swatch({ color }: { color: string }) {
  return (
    <svg className="ref-muestra" style={{ flex: "none" }} viewBox="0 0 40 24" width={40} height={24} aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="20" height="24" fill="#f7efdf" />
      <rect x="20" y="0" width="20" height="24" fill="#2e251b" />
      <rect x="0.5" y="0.5" width="39" height="23" rx="2" fill={color} stroke="#534a3a" strokeWidth="1" />
    </svg>
  );
}

/**
 * La tabla va dentro de un marco que se desplaza de lado. En un teléfono no
 * cabe entera: el marco recibe el foco (tabindex) y así se mueve con el
 * teclado. El título va fuera del marco, para que no se corte al desplazar.
 *
 *   Las variables de color…        ← título, quieto
 *   ┌──────────────────────────┐
 *   │ --tg-grass  #93b74d  … ──┼─▶ se desplaza
 *   └──────────────────────────┘
 */
export default function ColorTable({ lang = "es" }: { lang?: ColorTableLang }) {
  const w = WORDS[lang];
  const names = Object.keys(DAY) as TileColor[];
  const titleId = `ref-colores-titulo-${lang}`;
  return (
    <div className="ref-colores-bloque">
      <p className="ref-colores-titulo" id={titleId}>
        {w.caption}
      </p>
      <div className="ref-colores-marco" role="region" tabIndex={0} aria-labelledby={titleId}>
        <table className="ref-colores" aria-labelledby={titleId}>
          <thead>
            <tr>
              <th scope="col">{w.name}</th>
              <th scope="col">{w.day}</th>
              <th scope="col">{w.night}</th>
              <th scope="col">{w.used}</th>
            </tr>
          </thead>
          <tbody>
            {names.map((name) => (
              <tr key={name} id={name.slice(2)}>
                <th scope="row">
                  <code>{name}</code>
                </th>
                <td>
                  <span className="ref-color">
                    <Swatch color={DAY[name]} />
                    <code>{DAY[name]}</code>
                  </span>
                </td>
                <td>
                  <span className="ref-color">
                    <Swatch color={NIGHT[name]} />
                    <code>{NIGHT[name]}</code>
                  </span>
                </td>
                <td className="lamina-mono">{USED[name]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Cuántas cajas se corren al agrandar la ficha, contadas al construir la página.
//
// Una caja «se corre» cuando ya no queda centrada en su ancla: figureBox la
// tuvo que acotar al borde (de 3 a 97). Se revisan todas las anclas de las 24
// losetas, en sus cuatro giros.
import { anchorOf, BASE_TILES, figureBox, figureSpan, figureSize, layoutOf, poseOf, TURNS } from "losetario";

const SCALES = [1, 1.25, 1.4, 1.6];

export function countShifted(scale: number) {
  let total = 0;
  let shifted = 0;
  for (const t of BASE_TILES)
    for (const turn of TURNS)
      for (const label of new Set(layoutOf(t.id, turn).flat())) {
        const anchor = anchorOf(t.id, turn, label);
        if (!anchor) continue;
        const pose = poseOf(label);
        const [width, height] = figureSpan(figureSize(anchor.r, pose) * scale, pose);
        const box = figureBox(anchor, pose, scale);
        total += 1;
        if (Math.abs(box.x - (anchor.cx - width / 2)) > 1e-9 || Math.abs(box.y - (anchor.cy - height / 2)) > 1e-9) shifted += 1;
      }
  return { total, shifted };
}

type Lang = "es" | "en";

// En español el decimal va con coma; en inglés, con punto.
const decimal = (n: number, lang: Lang) => (lang === "es" ? String(n).replace(".", ",") : String(n));

export default function ScaleTable({ lang = "es" }: { lang?: Lang }) {
  return (
    <table>
      <thead>
        <tr>
          <th>
            <code>scale</code>
          </th>
          <th>{lang === "es" ? "Cajas que se corren" : "Boxes that shift"}</th>
        </tr>
      </thead>
      <tbody>
        {SCALES.map((scale) => {
          const { total, shifted } = countShifted(scale);
          return (
            <tr key={scale}>
              <td className="lamina-mono">{decimal(scale, lang)}</td>
              <td className="lamina-mono">
                {shifted} {lang === "es" ? "de" : "of"} {total}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

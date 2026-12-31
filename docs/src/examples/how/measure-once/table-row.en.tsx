// What the baked table keeps for tile D unturned, read with anchorOf: one
// point and one clearance per feature. None of this is computed when the tile
// is shown; it is only read.
//
//   anchorOf("D", 0, "C2") ──► { cx, cy, r } ──► figureSize(r) ──► figureBox
import { TileArt, tileById, anchorOf, figureBox, figureSize, poseOf, layoutOf, cssVariables, DAY } from "losetario";

const labels = [...new Set(layoutOf("D", 0).flat())].filter((label) => anchorOf("D", 0, label));

export default function TableRow() {
  return (
    <>
      <style>{`.tabla-d { ${cssVariables(DAY)} }`}</style>
      <svg className="tabla-d" viewBox="-4 -4 112 112" width={200} height={200} role="img" aria-label={`Tile D with the box of each anchor marked: ${labels.join(", ")}`}>
        <TileArt t={tileById("D")} uid="tabla-d" />
        {labels.map((label) => {
          const anchor = anchorOf("D", 0, label)!;
          const box = figureBox(anchor, poseOf(label));
          return (
            <g key={label}>
              <rect x={box.x} y={box.y} width={box.width} height={box.height} fill="none" stroke="#1e3a5f" strokeWidth={1} strokeDasharray="2 1.5" />
              <circle cx={anchor.cx} cy={anchor.cy} r={1.6} fill="#1e3a5f" />
            </g>
          );
        })}
      </svg>
      <table>
        <thead>
          <tr>
            <th>Label</th>
            <th>cx</th>
            <th>cy</th>
            <th>r</th>
            <th>Size</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((label) => {
            const { cx, cy, r } = anchorOf("D", 0, label)!;
            return (
              <tr key={label}>
                <td>
                  <code>{label}</code>
                </td>
                <td>{cx}</td>
                <td>{cy}</td>
                <td>{r}</td>
                <td>{figureSize(r, poseOf(label))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

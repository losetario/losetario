// What is at four points of tile D, according to the three questions.
//
//   labelAt    the 5×5 grid used for scoring: square cells
//   elementAt  the feature drawn there, with its curves
//   drawnAt    what kind of thing is seen: city, road, field or block
//
// Near the wall, the grid and the drawing may not agree.
import { TileArt, tileById, labelAt, elementAt, drawnAt, cssVariables, DAY } from "losetario";

// Points in tile units: x and y go from 0 to 100, y downwards.
const POINTS: [number, number][] = [
  [50, 10],
  [50, 22],
  [50, 42],
  [50, 90],
];

export default function Probe() {
  return (
    <>
      <style>{`.sonda { ${cssVariables(DAY)} }`}</style>
      <svg className="sonda" viewBox="-4 -4 112 112" width={200} height={200} role="img" aria-label="City to the north, road from east to west, with four numbered points">
        <TileArt t={tileById("D")} uid="sonda-d" />
        {POINTS.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={3.2} fill="#201b12" stroke="#f7efdf" strokeWidth={0.8} />
            <text x={x + 5} y={y + 2.2} fontSize={7} fill="#201b12" stroke="#f7efdf" strokeWidth={1.6} paintOrder="stroke">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <table>
        <thead>
          <tr>
            <th>Point</th>
            <th>labelAt</th>
            <th>elementAt</th>
            <th>drawnAt</th>
          </tr>
        </thead>
        <tbody>
          {POINTS.map(([x, y], i) => (
            <tr key={i}>
              <td>
                {i + 1} ({x}, {y})
              </td>
              <td>
                <code>{labelAt("D", 0, x, y)}</code>
              </td>
              <td>
                <code>{elementAt("D", 0, x, y)}</code>
              </td>
              <td>
                <code>{drawnAt("D", 0, x, y)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

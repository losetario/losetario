// A name for each tile, written ON ITS TURN.
//
// At 90° the city of tile D is no longer to the north. The name comes from the
// sides already turned (rotateEdges), so it never describes the unturned tile.
//
//   D, 0°    city to the north, road to the east, field to the south, road to the west
//   D, 90°   road to the north, city to the east, road to the south, field to the west
import { TileSvg, tileById, rotateEdges, cssVariables, DAY, type Edge, type TileId, type Turn } from "losetario";

const SIDES = ["north", "east", "south", "west"];

// The edge values are data and stay in Spanish. This map only translates them for display.
const NAMES: Record<Edge, string> = { ciudad: "city", camino: "road", campo: "field" };

/** «Tile D: city to the north, road to the east…», with the sides of the turned tile. */
export function tileName(id: TileId, turn: Turn): string {
  const sides = rotateEdges(tileById(id).edges, turn).map((edge, i) => `${NAMES[edge]} to the ${SIDES[i]}`);
  return `Tile ${id}: ${sides.join(", ")}`;
}

const TILES: [TileId, Turn][] = [
  ["D", 0],
  ["D", 90],
  ["E", 180],
];

export default function Named() {
  return (
    <>
      <style>{`.con-nombre .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <ul className="con-nombre" style={{ display: "flex", flexWrap: "wrap", gap: 12, listStyle: "none", padding: 0, margin: 0 }}>
        {TILES.map(([id, turn]) => (
          <li key={`${id}-${turn}`}>
            <TileSvg t={tileById(id)} turn={turn} uid={`nombre-${id}-${turn}`} size={96} label={tileName(id, turn)} />
          </li>
        ))}
      </ul>
    </>
  );
}

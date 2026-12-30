// Un nombre para cada loseta, escrito EN SU GIRO.
//
// A 90° la ciudad de la D ya no está al norte. El nombre sale de los lados ya
// girados (rotateEdges), así nunca describe la loseta sin girar.
//
//   D, 0°    ciudad al norte, camino al este, campo al sur, camino al oeste
//   D, 90°   camino al norte, ciudad al este, camino al sur, campo al oeste
import { TileSvg, tileById, rotateEdges, cssVariables, DAY, type TileId, type Turn } from "losetario";

const SIDES = ["norte", "este", "sur", "oeste"];

/** «Loseta D: ciudad al norte, camino al este…», con los lados de la loseta girada. */
export function tileName(id: TileId, turn: Turn): string {
  const sides = rotateEdges(tileById(id).edges, turn).map((edge, i) => `${edge} al ${SIDES[i]}`);
  return `Loseta ${id}: ${sides.join(", ")}`;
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

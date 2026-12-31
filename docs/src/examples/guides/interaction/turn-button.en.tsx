"use client";
// A tile that turns with a button. It is a client component: it keeps the turn.
//
//   click ──► turn + 90 ──► toTurn leaves it at 0, 90, 180 or 270 ──► <TileSvg turn>
//
// The accessible name comes from the sides already turned: it changes with the drawing.
import { useState } from "react";
import { TileSvg, tileById, toTurn, rotateEdges, cssVariables, DAY, type Edge, type Turn } from "losetario";

const tile = tileById("D");

// The edge values are data and stay in Spanish. This map only translates them for display.
const NAMES: Record<Edge, string> = { ciudad: "city", camino: "road", campo: "field" };

export default function TurnButton() {
  const [turn, setTurn] = useState<Turn>(0);
  // rotateEdges gives the four sides as they end up on screen: north, east, south, west.
  const [north, east, south, west] = rotateEdges(tile.edges, turn);
  const label = `North: ${NAMES[north]}. East: ${NAMES[east]}. South: ${NAMES[south]}. West: ${NAMES[west]}.`;

  return (
    <div>
      <style>{`
        .girar .tile-glyph { ${cssVariables(DAY)} }
        .girar-boton { font: inherit; margin-block: 0.75rem; padding: 0.35rem 0.8rem; border: 1px solid currentColor; border-radius: 2px; background: transparent; color: inherit; cursor: pointer; }
      `}</style>
      <div className="girar">
        <TileSvg t={tile} turn={turn} uid="girar-d" size={160} label={label} />
      </div>
      {/* toTurn(270 + 90) gives 0: no need for the modulo maths. */}
      <button type="button" className="girar-boton" onClick={() => setTurn((current) => toTurn(current + 90))}>
        Turn 90° clockwise
      </button>
      <p role="status">{label}</p>
    </div>
  );
}

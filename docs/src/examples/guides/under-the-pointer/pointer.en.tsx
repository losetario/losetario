"use client";
// What is under the pointer, live. It is a client component: it needs
// state and events.
//
//   pointer pixel ──► tile units (0–100) ──► elementAt
//
// TileSvg uses viewBox="-4 -4 112 112": the tile takes 100 of those 112
// units and the rest is the shadow margin. That is why 4 is subtracted.
import { useState, type PointerEvent } from "react";
import { TileSvg, tileById, elementAt, cssVariables, DAY, type TileId, type Turn } from "losetario";

/** Turns a point on the screen into tile units, inside TileSvg's <svg>. */
export function tilePoint(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }) {
  return {
    x: ((clientX - box.left) / box.width) * 112 - 4,
    y: ((clientY - box.top) / box.height) * 112 - 4,
  };
}

const ID: TileId = "L";
const TURN: Turn = 0;
// The <div> that listens to the pointer is the same size as the SVG: tilePoint measures the div.
const SIZE = 200;

export default function Pointer() {
  const [under, setUnder] = useState<string | null>(null);

  function onMove(event: PointerEvent<HTMLDivElement>) {
    const { x, y } = tilePoint(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
    setUnder(elementAt(ID, TURN, x, y));
  }

  return (
    <div>
      <style>{`.puntero .tile-glyph { ${cssVariables(DAY)} }`}</style>
      <div className="puntero" onPointerMove={onMove} onPointerLeave={() => setUnder(null)} style={{ width: SIZE, height: SIZE }}>
        <TileSvg t={tileById(ID)} turn={TURN} uid="puntero-l" size={SIZE} label="City to the north, crossroads to the east, south and west" />
      </div>
      <p aria-live="polite">{under ? `Under the pointer: ${under}` : "Move the pointer over the tile."}</p>
    </div>
  );
}

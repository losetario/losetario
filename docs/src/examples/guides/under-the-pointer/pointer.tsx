"use client";
// Lo que hay bajo el puntero, en vivo. Es un componente de cliente: necesita
// estado y eventos.
//
//   píxel del puntero ──► unidades de la loseta (0–100) ──► elementAt
//
// TileSvg usa viewBox="-4 -4 112 112": la loseta ocupa 100 de esas 112
// unidades y el resto es el margen de la sombra. Por eso se resta 4.
import { useState, type PointerEvent } from "react";
import { TileSvg, tileById, elementAt, cssVariables, DAY, type TileId, type Turn } from "losetario";

/** Pasa un punto de la pantalla a unidades de la loseta, dentro del <svg> de TileSvg. */
export function tilePoint(clientX: number, clientY: number, box: { left: number; top: number; width: number; height: number }) {
  return {
    x: ((clientX - box.left) / box.width) * 112 - 4,
    y: ((clientY - box.top) / box.height) * 112 - 4,
  };
}

const ID: TileId = "L";
const TURN: Turn = 0;
// El <div> que escucha el puntero mide lo mismo que el SVG: tilePoint mide el div.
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
        <TileSvg t={tileById(ID)} turn={TURN} uid="puntero-l" size={SIZE} label="Ciudad al norte, cruce de caminos al este, sur y oeste" />
      </div>
      <p aria-live="polite">{under ? `Bajo el puntero: ${under}` : "Pasa el puntero sobre la loseta."}</p>
    </div>
  );
}

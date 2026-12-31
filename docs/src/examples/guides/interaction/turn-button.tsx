"use client";
// Una loseta que gira con un botón. Es un componente de cliente: guarda el giro.
//
//   clic ──► giro + 90 ──► toTurn lo deja en 0, 90, 180 o 270 ──► <TileSvg turn>
//
// El nombre accesible sale de los lados ya girados: al girar, cambia con el dibujo.
import { useState } from "react";
import { TileSvg, tileById, toTurn, rotateEdges, cssVariables, DAY, type Turn } from "losetario";

const tile = tileById("D");

export default function TurnButton() {
  const [turn, setTurn] = useState<Turn>(0);
  // rotateEdges da los cuatro lados como quedan en pantalla: norte, este, sur, oeste.
  const [north, east, south, west] = rotateEdges(tile.edges, turn);
  const label = `Norte: ${north}. Este: ${east}. Sur: ${south}. Oeste: ${west}.`;

  return (
    <div>
      <style>{`
        .girar .tile-glyph { ${cssVariables(DAY)} }
        .girar-boton { font: inherit; margin-block: 0.75rem; padding: 0.35rem 0.8rem; border: 1px solid currentColor; border-radius: 2px; background: transparent; color: inherit; cursor: pointer; }
      `}</style>
      <div className="girar">
        <TileSvg t={tile} turn={turn} uid="girar-d" size={160} label={label} />
      </div>
      {/* toTurn(270 + 90) da 0: no hace falta la cuenta del módulo. */}
      <button type="button" className="girar-boton" onClick={() => setTurn((current) => toTurn(current + 90))}>
        Girar 90° a la derecha
      </button>
      <p role="status">{label}</p>
    </div>
  );
}

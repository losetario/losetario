// El tablero de una partida, dibujado desde su lista de jugadas.
//
//   jugadas ──► un <g> por loseta, corrido a su casilla ──► <TileArt>
//                 └─ si dejó una ficha: anchorOf ──► figureBox ──► tu dibujo
//
// Es una función del estado: las mismas jugadas dan el mismo SVG, en el
// servidor o en el navegador. No guarda nada ni usa hooks.
import { TileArt, tileById, anchorOf, figureBox, poseOf, detailFor, cssVariables, DAY, type FigurePose } from "losetario";
import { boundsOf, simulate, type Move } from "./simulation";

export const PLAYER_NAMES = ["Rojo", "Azul"];
export const PLAYER_COLORS = ["#b3261e", "#1e3a5f"];

/** Una casilla nunca se dibuja más grande que esto, en píxeles. */
const MAX_CELL_PX = 80;
/** El aire para la sombra del canto, que se sale 3 unidades a la derecha y 4 hacia abajo. */
const SHADOW = 4;

// La ficha: un peón. Va en coordenadas de la plantilla (38 × 48 de pie,
// 40 × 40 acostada) y cabe en la envolvente, así que no tapa nada construido.
export const FIGURE: Record<FigurePose, { viewBox: string; d: string }> = {
  standing: { viewBox: "0 0 38 48", d: "M12.5 14a7 7 0 1 0 14 0a7 7 0 1 0-14 0ZM15.5 21H24.5L28 35.5H12Z" },
  lying: { viewBox: "0 0 40 40", d: "M5.5 20a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0ZM18.5 16L31 14.5V26.5L18.5 24Z" },
};

type Props = {
  /** Las jugadas hechas hasta ahora. La última va con un marco. */
  moves: readonly Move[];
  /** Las jugadas que fijan el tamaño: la partida entera, para que el tablero no salte al crecer. */
  frame?: readonly Move[];
  /** El ancho que el tablero puede ocupar en la página, en píxeles. */
  width?: number;
};

export function GameBoard({ moves, frame = moves, width = 720 }: Props) {
  const { minX, minY, columns, rows } = boundsOf(frame);
  // El tamaño con que se VE cada casilla decide cuánto detalle se dibuja:
  // en un teléfono las casillas son chicas y cada loseta baja sola de detalle.
  const cellPx = Math.max(1, Math.min(MAX_CELL_PX, Math.floor(width / columns)));
  const units = { width: columns * 100 + SHADOW, height: rows * 100 + SHADOW };
  const last = moves[moves.length - 1];

  return (
    <>
      {/* "partida-mesa" es una clase tuya: cualquier nombre sirve, solo tiene que envolver las losetas. */}
      <style>{`.partida-mesa { ${cssVariables(DAY)} }`}</style>
      <svg
        className="partida-mesa"
        viewBox={`${minX * 100} ${minY * 100} ${units.width} ${units.height}`}
        width={(units.width * cellPx) / 100}
        height={(units.height * cellPx) / 100}
        // Si la página es más angosta que `width`, el dibujo se achica en vez de salirse.
        style={{ maxWidth: "100%", height: "auto" }}
        role="img"
        aria-label={`Tablero con ${moves.length} losetas`}
      >
        {/* La mesa: el lugar que va a ocupar la partida entera. */}
        <rect x={minX * 100} y={minY * 100} width={columns * 100} height={rows * 100} rx={8} fill="currentColor" fillOpacity={0.06} />
        {moves.map((move) => (
          <g key={`${move.x},${move.y}`} transform={`translate(${move.x * 100} ${move.y * 100})`}>
            {/* Un uid por casilla: sale de su posición, así nunca se repite. */}
            <TileArt t={tileById(move.id)} turn={move.turn} uid={`partida-${move.x}-${move.y}`} detail={detailFor(cellPx)} />
            {move.figure && <Figure move={move} label={move.figure} />}
          </g>
        ))}
        {/* La última jugada, enmarcada con el color de quien la hizo. */}
        {last.player >= 0 && <rect className="partida-ultima" x={last.x * 100 + 2} y={last.y * 100 + 2} width={96} height={96} rx={8} fill="none" stroke={PLAYER_COLORS[last.player]} strokeWidth={4} />}
      </svg>
    </>
  );
}

/** La ficha de una jugada, en el ancla de su lugar y con el color de su jugador. */
function Figure({ move, label }: { move: Move; label: string }) {
  const anchor = anchorOf(move.id, move.turn, label);
  if (!anchor) return null;
  const pose = poseOf(label); // de pie, o acostada si el lugar es un campo
  const box = figureBox(anchor, pose);
  return (
    <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox={FIGURE[pose].viewBox}>
      <path d={FIGURE[pose].d} fill={PLAYER_COLORS[move.player]} stroke="#f7efdf" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

/** Para ver el tablero solo: la partida 217 con 30 losetas en la mesa. */
export default function Snapshot() {
  const game = simulate(217);
  return <GameBoard moves={game.slice(0, 30)} frame={game} />;
}

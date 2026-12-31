// The board of a game, drawn from its list of moves.
//
//   moves ──► one <g> per tile, moved to its cell ──► <TileArt>
//               └─ if it left a figure: anchorOf ──► figureBox ──► your drawing
//
// It is a function of the state: the same moves give the same SVG, on the
// server or in the browser. It keeps nothing and uses no hooks.
import { TileArt, tileById, anchorOf, figureBox, poseOf, detailFor, cssVariables, DAY, type FigurePose } from "losetario";
import { boundsOf, simulate, type Move } from "./simulation.en";

export const PLAYER_NAMES = ["Red", "Blue"];
export const PLAYER_COLORS = ["#b3261e", "#1e3a5f"];

/** A cell is never drawn bigger than this, in pixels. */
const MAX_CELL_PX = 80;
/** Room for the edge shadow, which sticks out 3 units to the right and 4 downwards. */
const SHADOW = 4;

// The figure: a pawn. It is in template coordinates (38 × 48 standing,
// 40 × 40 lying) and fits in the envelope, so it covers nothing built.
export const FIGURE: Record<FigurePose, { viewBox: string; d: string }> = {
  standing: { viewBox: "0 0 38 48", d: "M12.5 14a7 7 0 1 0 14 0a7 7 0 1 0-14 0ZM15.5 21H24.5L28 35.5H12Z" },
  lying: { viewBox: "0 0 40 40", d: "M5.5 20a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0ZM18.5 16L31 14.5V26.5L18.5 24Z" },
};

type Props = {
  /** The moves made so far. The last one gets a frame. */
  moves: readonly Move[];
  /** The moves that fix the size: the whole game, so the board does not jump as it grows. */
  frame?: readonly Move[];
  /** The width the board can take on the page, in pixels. */
  width?: number;
};

export function GameBoard({ moves, frame = moves, width = 720 }: Props) {
  const { minX, minY, columns, rows } = boundsOf(frame);
  // The size each cell is SEEN at decides how much detail is drawn:
  // on a phone the cells are small and each tile drops its detail by itself.
  const cellPx = Math.max(1, Math.min(MAX_CELL_PX, Math.floor(width / columns)));
  const units = { width: columns * 100 + SHADOW, height: rows * 100 + SHADOW };
  const last = moves[moves.length - 1];

  return (
    <>
      {/* "partida-mesa" is a class of yours: any name works, it only has to wrap the tiles. */}
      <style>{`.partida-mesa { ${cssVariables(DAY)} }`}</style>
      <svg
        className="partida-mesa"
        viewBox={`${minX * 100} ${minY * 100} ${units.width} ${units.height}`}
        width={(units.width * cellPx) / 100}
        height={(units.height * cellPx) / 100}
        // If the page is narrower than `width`, the drawing shrinks instead of spilling out.
        style={{ maxWidth: "100%", height: "auto" }}
        role="img"
        aria-label={`Board with ${moves.length} tiles`}
      >
        {/* The table: the space the whole game will take. */}
        <rect x={minX * 100} y={minY * 100} width={columns * 100} height={rows * 100} rx={8} fill="currentColor" fillOpacity={0.06} />
        {moves.map((move) => (
          <g key={`${move.x},${move.y}`} transform={`translate(${move.x * 100} ${move.y * 100})`}>
            {/* One uid per cell: it comes from its position, so it never repeats. */}
            <TileArt t={tileById(move.id)} turn={move.turn} uid={`partida-${move.x}-${move.y}`} detail={detailFor(cellPx)} />
            {move.figure && <Figure move={move} label={move.figure} />}
          </g>
        ))}
        {/* The last move, framed in the colour of whoever made it. */}
        {last.player >= 0 && <rect className="partida-ultima" x={last.x * 100 + 2} y={last.y * 100 + 2} width={96} height={96} rx={8} fill="none" stroke={PLAYER_COLORS[last.player]} strokeWidth={4} />}
      </svg>
    </>
  );
}

/** A move's figure, on the anchor of its place and in its player's colour. */
function Figure({ move, label }: { move: Move; label: string }) {
  const anchor = anchorOf(move.id, move.turn, label);
  if (!anchor) return null;
  const pose = poseOf(label); // standing, or lying if the place is a field
  const box = figureBox(anchor, pose);
  return (
    <svg x={box.x} y={box.y} width={box.width} height={box.height} viewBox={FIGURE[pose].viewBox}>
      <path d={FIGURE[pose].d} fill={PLAYER_COLORS[move.player]} stroke="#f7efdf" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

/** To see the board on its own: game 217 with 30 tiles on the table. */
export default function Snapshot() {
  const game = simulate(217);
  return <GameBoard moves={game.slice(0, 30)} frame={game} />;
}

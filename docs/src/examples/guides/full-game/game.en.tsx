// The whole game, move by move.
//
//   simulate(seed) ──► every move ──► the first `step` ones ──► <GameBoard>
//
// The component keeps two numbers: the seed and how many tiles are on the
// table. The board, the text and the figures left come from there. Stepping,
// playing or restarting is changing that second number.
import { useEffect, useMemo, useRef, useState } from "react";
import { TileBack, TileSvg, tileById, cssVariables, DAY } from "losetario";
import { FIGURES_EACH, simulate, type Move } from "./simulation.en";
import { GameBoard, PLAYER_COLORS, PLAYER_NAMES } from "./game-board.en";

const FIRST_SEED = 217;
/** How many tiles the page starts with: enough to show a board. */
const FIRST_STEP = 20;
/** How often a tile lands while playing, in milliseconds. */
const TICK_MS = 600;

const PLACE_NAMES: Record<string, string> = { C: "the city", R: "the road", F: "the field", M: "the monastery" };

/** The last move, told in one sentence. */
function describe(moves: readonly Move[], total: number): string {
  const last = moves[moves.length - 1];
  if (last.player < 0) return "The starting tile is on the table.";
  const turned = last.turn === 0 ? "" : ` turned ${last.turn}°`;
  const figure = last.figure ? ` and left a figure on ${PLACE_NAMES[last.figure[0]]}` : "";
  return `Move ${moves.length - 1} of ${total - 1}: ${PLAYER_NAMES[last.player]} placed tile ${last.id}${turned}${figure}.`;
}

export default function Game() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [step, setStep] = useState(FIRST_STEP);
  const [playing, setPlaying] = useState(false);

  // The whole game is worked out once per seed. Stepping does not redo it.
  const game = useMemo(() => simulate(seed), [seed]);
  const moves = game.slice(0, step);
  const finished = step >= game.length;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setStep((current) => current + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [playing]);

  // When it reaches the last tile, playback stops by itself.
  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);

  // The real width of the table on the page. The board uses it to choose the
  // size of the cells and, with that, the detail of each tile.
  const table = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const element = table.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The tile to be played now: the first one not yet on the table.
  const next = game[step];

  const figuresLeft = PLAYER_NAMES.map((_, player) => FIGURES_EACH - moves.filter((move) => move.player === player && move.figure).length);

  return (
    <div className="partida">
      <style>{`
        .partida-controles { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-block-end: 0.75rem; }
        .partida-controles button { font: inherit; padding: 0.35rem 0.8rem; border: 1px solid currentColor; border-radius: 2px; background: transparent; color: inherit; cursor: pointer; }
        .partida-controles button:disabled { opacity: 0.5; cursor: default; }
        .partida-fichas { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 0 0 0.75rem; padding: 0; list-style: none; }
        .partida-color { display: inline-block; width: 0.75em; height: 0.75em; margin-inline-end: 0.4em; border-radius: 50%; }
        .partida-bolsa { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.25rem; margin: 0 0 0.75rem; }
        .partida-bolsa span { display: inline-flex; align-items: center; gap: 0.5rem; }
        .partida-bolsa .tile-glyph { ${cssVariables(DAY)} }
      `}</style>

      <div className="partida-controles">
        <button type="button" onClick={() => setStep((current) => current + 1)} disabled={finished || playing}>
          Next move
        </button>
        <button type="button" onClick={() => setPlaying((current) => !current)} disabled={finished}>
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStep(1);
          }}
          disabled={step === 1}
        >
          Restart
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setSeed((current) => current + 1);
            setStep(1);
          }}
        >
          Another game
        </button>
      </div>

      {/* The text changes with each move: a screen reader announces it. */}
      <p role="status">{describe(moves, game.length)}</p>
      <ul className="partida-fichas">
        {PLAYER_NAMES.map((name, player) => (
          <li key={name}>
            <span className="partida-color" style={{ background: PLAYER_COLORS[player] }} />
            {name}: {figuresLeft[player]} figures left
          </li>
        ))}
      </ul>

      {/* The bag face down and the next tile face up. TileBack brings its own colours: it uses no variables. */}
      <p className="partida-bolsa">
        <span>
          <TileBack size={40} />
          {game.length - moves.length} left in the bag
        </span>
        {next && (
          <span>
            <TileSvg t={tileById(next.id)} uid="partida-sigue" size={40} />
            Next up: tile {next.id}
          </span>
        )}
      </p>

      <div ref={table}>
        <GameBoard moves={moves} frame={game} width={width} />
      </div>
    </div>
  );
}

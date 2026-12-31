// La partida completa, jugada a jugada.
//
//   simulate(semilla) ──► todas las jugadas ──► las primeras `step` ──► <GameBoard>
//
// El componente guarda dos números: la semilla y cuántas losetas hay en la
// mesa. El tablero, el texto y las fichas que quedan salen de ahí. Avanzar,
// reproducir o reiniciar es cambiar ese segundo número.
import { useEffect, useMemo, useRef, useState } from "react";
import { TileBack, TileSvg, tileById, cssVariables, DAY } from "losetario";
import { FIGURES_EACH, simulate, type Move } from "./simulation";
import { GameBoard, PLAYER_COLORS, PLAYER_NAMES } from "./game-board";

const FIRST_SEED = 217;
/** Con cuántas losetas parte la página: suficientes para que se vea un tablero. */
const FIRST_STEP = 20;
/** Cada cuánto cae una loseta al reproducir, en milisegundos. */
const TICK_MS = 600;

const PLACE_NAMES: Record<string, string> = { C: "la ciudad", R: "el camino", F: "el campo", M: "el monasterio" };

/** La última jugada, contada en una frase. */
function describe(moves: readonly Move[], total: number): string {
  const last = moves[moves.length - 1];
  if (last.player < 0) return "La loseta inicial está en la mesa.";
  const turned = last.turn === 0 ? "" : ` girada ${last.turn}°`;
  const figure = last.figure ? ` y dejó una ficha en ${PLACE_NAMES[last.figure[0]]}` : "";
  return `Jugada ${moves.length - 1} de ${total - 1}: ${PLAYER_NAMES[last.player]} puso la loseta ${last.id}${turned}${figure}.`;
}

export default function Game() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [step, setStep] = useState(FIRST_STEP);
  const [playing, setPlaying] = useState(false);

  // La partida entera se calcula una vez por semilla. Avanzar no la recalcula.
  const game = useMemo(() => simulate(seed), [seed]);
  const moves = game.slice(0, step);
  const finished = step >= game.length;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setStep((current) => current + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [playing]);

  // Al llegar a la última loseta, la reproducción se detiene sola.
  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);

  // El ancho real de la mesa en la página. El tablero lo usa para elegir el
  // tamaño de las casillas y, con eso, el detalle de cada loseta.
  const table = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const element = table.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // La loseta que se va a jugar ahora: la primera que todavía no está en la mesa.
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
          Jugada siguiente
        </button>
        <button type="button" onClick={() => setPlaying((current) => !current)} disabled={finished}>
          {playing ? "Pausar" : "Reproducir"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStep(1);
          }}
          disabled={step === 1}
        >
          Reiniciar
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setSeed((current) => current + 1);
            setStep(1);
          }}
        >
          Otra partida
        </button>
      </div>

      {/* El texto cambia con cada jugada: un lector de pantalla lo anuncia. */}
      <p role="status">{describe(moves, game.length)}</p>
      <ul className="partida-fichas">
        {PLAYER_NAMES.map((name, player) => (
          <li key={name}>
            <span className="partida-color" style={{ background: PLAYER_COLORS[player] }} />
            {name}: le quedan {figuresLeft[player]} fichas
          </li>
        ))}
      </ul>

      {/* La bolsa boca abajo y la loseta que sigue boca arriba. TileBack trae sus colores: no usa variables. */}
      <p className="partida-bolsa">
        <span>
          <TileBack size={40} />
          Quedan {game.length - moves.length} en la bolsa
        </span>
        {next && (
          <span>
            <TileSvg t={tileById(next.id)} uid="partida-sigue" size={40} />
            Sigue la loseta {next.id}
          </span>
        )}
      </p>

      <div ref={table}>
        <GameBoard moves={moves} frame={game} width={width} />
      </div>
    </div>
  );
}

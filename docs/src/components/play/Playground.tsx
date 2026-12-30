// El área de pruebas: la única isla del sitio (client:visible).
//
//   ┌ controles ───────────┐   ┌ la loseta ─────────┐
//   │ Loseta   [D ▾]       │   │                    │
//   │ Giro     ○0 ●90 …    │   │      320 px        │
//   │ Detalle  ●completo … │   │                    │
//   │ Casas    ● según …   │   └────────────────────┘
//   │ Paleta   ● día ○ …   │   el JSX que la dibuja  [Copiar]
//   └──────────────────────┘
//
// El estado vive en la URL (state.ts): al cargar se lee y con cada cambio se
// reescribe con replaceState, sin sumar entradas al historial. El primer
// dibujo es el de fábrica, el mismo que trae el HTML del build; la URL se lee
// recién después de hidratar, así React no encuentra dos dibujos distintos.
//
// El nombre accesible lo escribe describeTile en el giro de ese momento.
// Lo único que se mueve es el giro (180 ms), y solo si quien mira no pidió
// calma (prefers-reduced-motion).
import { useEffect, useId, useRef, useState } from "react";
import { BASE_TILES, cssVariables, DAY, NIGHT, TileSvg, tileById, type TileDetail, type TileHouses, type TileId, type Turn } from "losetario";
import { describeTile } from "../../lib/describe";
import {
  DEFAULT_STATE,
  DETAIL_VALUES,
  jsxFor,
  nextTurn,
  PALETTE_VALUES,
  readState,
  STAGE_SIZE,
  TURN_VALUES,
  turnDelta,
  writeState,
  type Palette,
  type PlayState,
} from "./state";
import "./play.css";

const DETAIL_NAMES: Record<TileDetail, string> = { full: "Completo", mini: "Mini", micro: "Micro" };
const PALETTE_NAMES: Record<Palette, string> = { day: "Día", night: "Noche" };
const HOUSES_OPTIONS: { value: TileHouses | undefined; name: string }[] = [
  { value: undefined, name: "Las del detalle" },
  { value: "town", name: "Pueblo" },
  { value: "village", name: "Aldea" },
];

// Los colores de la loseta grande, solo dentro del escenario: el resto de la
// página sigue con los suyos.
const STAGE_COLORS = `
  .play-escenario[data-paleta="day"] .tile-glyph { ${cssVariables(DAY)} }
  .play-escenario[data-paleta="night"] .tile-glyph { ${cssVariables(NIGHT)} }
`;

type Copy = "idle" | "done" | "failed";

/** Un grupo de botones de radio nativos con su leyenda. */
function Choice<T>({ legend, name, options, value, onChange }: { legend: string; name: string; options: { value: T; name: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="play-grupo">
      <legend>{legend}</legend>
      <div className="play-opciones">
        {options.map((o) => (
          <label key={String(o.value)} className="play-opcion">
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Playground() {
  const [state, setState] = useState<PlayState>(DEFAULT_STATE);
  const [copy, setCopy] = useState<Copy>("idle");
  const [ready, setReady] = useState(false);
  const spin = useRef<HTMLSpanElement>(null);
  const lastTurn = useRef<Turn>(DEFAULT_STATE.turn);
  const ids = useId();

  // Al hidratar: el estado que trae la URL. Sin animar el giro.
  useEffect(() => {
    const fromUrl = readState(window.location.search);
    lastTurn.current = fromUrl.turn;
    setState(fromUrl);
    setReady(true);
  }, []);

  // Con cada cambio: la URL dice lo mismo que la pantalla.
  const query = writeState(state);
  useEffect(() => {
    if (!ready) return;
    const url = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [query, ready]);

  // El giro: la loseta ya se dibuja en el giro nuevo; el envoltorio arranca
  // girado hacia atrás y vuelve a 0 en 180 ms.
  useEffect(() => {
    const from = lastTurn.current;
    lastTurn.current = state.turn;
    const el = spin.current;
    if (from === state.turn || !el || typeof el.animate !== "function") return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    el.animate([{ transform: `rotate(${-turnDelta(from, state.turn)}deg)` }, { transform: "rotate(0deg)" }], { duration: 180, easing: "ease-out" });
  }, [state.turn]);

  // El aviso de copiado se borra solo, para que el próximo se vuelva a leer.
  useEffect(() => {
    if (copy === "idle") return;
    const timer = window.setTimeout(() => setCopy("idle"), 3000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  const set = (patch: Partial<PlayState>) => setState((curr) => ({ ...curr, ...patch }));
  const tile = tileById(state.id);
  const name = describeTile(tile, state.turn, "es");
  const code = jsxFor(state, name);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  };

  return (
    <div className="play-marco lamina-demo not-content">
      <div className="play">
        <style>{STAGE_COLORS}</style>
        <form className="play-controles" onSubmit={(e) => e.preventDefault()} aria-label="Controles de la loseta">
          <div className="play-grupo">
            <label htmlFor={`${ids}-loseta`} className="play-rotulo">
              Loseta
            </label>
            <select id={`${ids}-loseta`} value={state.id} onChange={(e) => set({ id: e.currentTarget.value as TileId })}>
              {BASE_TILES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {describeTile(t, 0, "es")}
                </option>
              ))}
            </select>
          </div>
          <Choice legend="Giro" name={`${ids}-giro`} options={TURN_VALUES.map((t) => ({ value: t, name: `${t}°` }))} value={state.turn} onChange={(turn) => set({ turn })} />
          <button type="button" className="play-boton" onClick={() => setState((curr) => ({ ...curr, turn: nextTurn(curr.turn) }))}>
            Girar 90° a la derecha
          </button>
          <Choice legend="Detalle" name={`${ids}-detalle`} options={DETAIL_VALUES.map((d) => ({ value: d, name: DETAIL_NAMES[d] }))} value={state.detail} onChange={(detail) => set({ detail })} />
          <Choice legend="Casas" name={`${ids}-casas`} options={HOUSES_OPTIONS} value={state.houses} onChange={(houses) => set({ houses })} />
          <Choice legend="Paleta" name={`${ids}-paleta`} options={PALETTE_VALUES.map((p) => ({ value: p, name: PALETTE_NAMES[p] }))} value={state.palette} onChange={(palette) => set({ palette })} />
        </form>

        <figure className="play-escenario" data-paleta={state.palette}>
          <span className="play-giro" ref={spin}>
            <TileSvg t={tile} turn={state.turn} size={STAGE_SIZE} uid="play-loseta" label={name} detail={state.detail} houses={state.houses} />
          </span>
          <figcaption>
            <span className="play-datos">
              {[state.id, `${state.turn}°`, state.detail, ...(state.houses ? [state.houses] : []), state.palette === "night" ? "NIGHT" : "DAY"].join(" · ")}
            </span>
            <span>{name}</span>
          </figcaption>
        </figure>

        <div className="play-codigo">
          <div className="play-codigo-cabeza">
            <span className="play-rotulo">
              El JSX de esta loseta
            </span>
            <button type="button" className="play-boton" onClick={copyCode}>
              Copiar JSX
            </button>
          </div>
          <pre tabIndex={0}>
            <code>{code}</code>
          </pre>
          <p className="play-aviso" role="status">
            {copy === "done" ? "Copiado." : copy === "failed" ? "No se pudo copiar. Selecciona el código y cópialo a mano." : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

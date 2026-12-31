// La guía «Una partida completa»: lo que su texto promete, comprobado.
//
//   simulation.ts ──► ¿cada loseta calza con sus vecinas? ¿la bolsa es la del juego?
//   game-board.tsx ──► ¿una loseta por jugada, una ficha por ficha, el peón dentro
//                      de su envolvente?
//   game.tsx ──► ¿se dibuja igual en el servidor (sin efectos) y dice la jugada?
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { anchorOf, BASE_TILES, rotateEdges, tileById } from "losetario";
import { ENVELOPE, depthOf } from "../src/components/guides/envelope";
import { boundsOf, FIGURES_EACH, figurePlaces, placesFor, PLAYERS, shuffledBag, simulate, touching, type Move } from "../src/examples/guides/full-game/simulation";
import Snapshot, { FIGURE, GameBoard } from "../src/examples/guides/full-game/game-board";
import Game from "../src/examples/guides/full-game/game";

const SEEDS = [1, 2, 3, 7, 11, 42, 99, 217, 218];

describe("simulation.ts", () => {
  it("la bolsa trae las 71 losetas que quedan al sacar la inicial", () => {
    const bag = shuffledBag(() => 0.5);
    expect(bag.length).toBe(71);
    for (const t of BASE_TILES) expect(bag.filter((id) => id === t.id).length, t.id).toBe(t.id === "D" ? t.count - 1 : t.count);
  });

  it("la misma semilla da la misma partida, y otra semilla da otra", () => {
    expect(simulate(217)).toEqual(simulate(217));
    expect(simulate(217)).not.toEqual(simulate(218));
  });

  it("parte con la D en el centro, sin girar y sin dueño", () => {
    expect(simulate(1)[0]).toEqual({ id: "D", turn: 0, x: 0, y: 0, player: -1, figure: null });
  });

  it("la partida de la página usa las 72 losetas", () => {
    expect(simulate(217).length).toBe(72);
  });

  for (const seed of SEEDS) {
    it(`semilla ${seed}: todo calza, nadie comparte casilla y los turnos se alternan`, () => {
      const moves = simulate(seed);
      const board = new Map<string, Move>(moves.map((m) => [`${m.x},${m.y}`, m]));
      expect(board.size, "una loseta por casilla").toBe(moves.length);
      // Cada lado contra su vecino, mirando el tablero terminado.
      for (const m of moves) {
        const edges = rotateEdges(tileById(m.id).edges, m.turn);
        const east = board.get(`${m.x + 1},${m.y}`);
        const south = board.get(`${m.x},${m.y + 1}`);
        if (east) expect(rotateEdges(tileById(east.id).edges, east.turn)[3], `(${m.x}, ${m.y}) con su vecina del este`).toBe(edges[1]);
        if (south) expect(rotateEdges(tileById(south.id).edges, south.turn)[0], `(${m.x}, ${m.y}) con su vecina del sur`).toBe(edges[2]);
      }
      // Cada jugada tocaba a alguien cuando se hizo.
      const sofar = new Map<string, Move>([["0,0", moves[0]]]);
      for (const m of moves.slice(1)) {
        expect(touching(sofar, tileById(m.id), m.turn, m.x, m.y), `${m.id} en (${m.x}, ${m.y})`).toBeGreaterThan(0);
        sofar.set(`${m.x},${m.y}`, m);
      }
      moves.slice(1).forEach((m, i) => expect(m.player).toBe(i % PLAYERS));
    });

    it(`semilla ${seed}: cada ficha tiene ancla y nadie pone más de ${FIGURES_EACH}`, () => {
      const moves = simulate(seed);
      for (const m of moves) if (m.figure) expect(anchorOf(m.id, m.turn, m.figure), `${m.id} ${m.turn}° ${m.figure}`).not.toBeNull();
      for (let player = 0; player < PLAYERS; player++) expect(moves.filter((m) => m.player === player && m.figure).length).toBeLessThanOrEqual(FIGURES_EACH);
    });
  }

  it("una loseta no se pone sobre otra, ni suelta, ni con un lado que no calza", () => {
    const start = simulate(1)[0];
    const board = new Map([["0,0", start]]);
    const d = tileById("D"); // ciudad al norte, camino al este y al oeste, campo al sur
    expect(touching(board, d, 0, 0, 0), "casilla ocupada").toBe(0);
    expect(touching(board, d, 0, 5, 5), "sin vecinas").toBe(0);
    expect(touching(board, d, 0, 1, 0), "camino con camino").toBe(1);
    expect(touching(board, d, 90, 1, 0), "campo contra camino").toBe(0);
  });

  it("placesFor solo ofrece casillas libres pegadas al tablero", () => {
    const board = new Map([["0,0", simulate(1)[0]]]);
    const places = placesFor(board, tileById("D"));
    expect(places.length).toBeGreaterThan(0);
    for (const p of places) expect(Math.abs(p.x) + Math.abs(p.y)).toBe(1);
  });

  it("figurePlaces da las etiquetas con ancla de la loseta", () => {
    expect(figurePlaces("D", 0)).toEqual(["C2", "F3", "F4", "R1"]);
  });

  it("boundsOf mide el rectángulo que ocupan las jugadas", () => {
    const at = (x: number, y: number): Move => ({ id: "D", turn: 0, x, y, player: 0, figure: null });
    expect(boundsOf([at(0, 0), at(-2, 1), at(3, -1)])).toEqual({ minX: -2, minY: -1, columns: 6, rows: 3 });
  });
});

describe("game-board.tsx", () => {
  it("dibuja una loseta por jugada y una ficha por cada ficha puesta", () => {
    const moves = simulate(217).slice(0, 30);
    const html = renderToStaticMarkup(<GameBoard moves={moves} />);
    expect(html.match(/<g transform="translate\(/g)?.length).toBe(30);
    expect(html.match(/<svg x="/g)?.length ?? 0).toBe(moves.filter((m) => m.figure).length);
    expect(html).toContain('aria-label="Tablero con 30 losetas"');
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it("con `frame`, el tablero mide lo mismo en la primera jugada que en la última", () => {
    const game = simulate(217);
    const size = (n: number) => renderToStaticMarkup(<GameBoard moves={game.slice(0, n)} frame={game} />).match(/viewBox="([^"]+)" width="([\d.]+)" height="([\d.]+)"/)!.slice(1);
    expect(size(1)).toEqual(size(game.length));
  });

  it("un tablero angosto dibuja casillas más chicas y con menos detalle", () => {
    const game = simulate(217);
    const wide = renderToStaticMarkup(<GameBoard moves={game} width={720} />);
    const narrow = renderToStaticMarkup(<GameBoard moves={game} width={340} />);
    const widthOf = (html: string) => Number(html.match(/ width="([\d.]+)" height=/)![1]);
    expect(widthOf(narrow)).toBeLessThanOrEqual(340 * 1.01);
    expect(widthOf(wide)).toBeLessThanOrEqual(720 * 1.01);
    expect(narrow.length).toBeLessThan(wide.length);
  });

  it("ningún uid se repite en el tablero", () => {
    const html = renderToStaticMarkup(<GameBoard moves={simulate(7)} />);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la loseta inicial sola va sin marco de última jugada", () => {
    expect(renderToStaticMarkup(<GameBoard moves={simulate(1).slice(0, 1)} />)).not.toContain("partida-ultima");
    expect(renderToStaticMarkup(<GameBoard moves={simulate(1).slice(0, 2)} />)).toContain("partida-ultima");
  });

  it("el peón cabe en su envolvente, con su trazo, de pie y acostado", () => {
    // El trazo mide 1,5: el borde del dibujo queda 0,75 más afuera que el camino.
    const EDGE = 0.75;
    // De pie: la cabeza (círculo de centro 19,5, 14 y radio 7) y el cuerpo.
    for (let k = 0; k < 360; k += 5) {
      const a = (k / 180) * Math.PI;
      expect(depthOf(ENVELOPE.standing, 19.5 + 7 * Math.cos(a), 14 + 7 * Math.sin(a)), `cabeza de pie a ${k}°`).toBeGreaterThanOrEqual(EDGE);
      expect(depthOf(ENVELOPE.lying, 12 + 6.5 * Math.cos(a), 20 + 6.5 * Math.sin(a)), `cabeza acostada a ${k}°`).toBeGreaterThanOrEqual(EDGE);
    }
    const standing: [number, number][] = [[15.5, 21], [24.5, 21], [28, 35.5], [12, 35.5]];
    const lying: [number, number][] = [[18.5, 16], [31, 14.5], [31, 26.5], [18.5, 24]];
    for (const [x, y] of standing) expect(depthOf(ENVELOPE.standing, x, y), `cuerpo de pie (${x}, ${y})`).toBeGreaterThanOrEqual(EDGE);
    for (const [x, y] of lying) expect(depthOf(ENVELOPE.lying, x, y), `cuerpo acostado (${x}, ${y})`).toBeGreaterThanOrEqual(EDGE);
    // Los puntos de arriba son los del trazo que se dibuja.
    expect(FIGURE.standing.d).toBe("M12.5 14a7 7 0 1 0 14 0a7 7 0 1 0-14 0ZM15.5 21H24.5L28 35.5H12Z");
    expect(FIGURE.lying.d).toBe("M5.5 20a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0ZM18.5 16L31 14.5V26.5L18.5 24Z");
  });

  it("la muestra de la página trae 30 losetas", () => {
    expect(renderToStaticMarkup(<Snapshot />)).toContain('aria-label="Tablero con 30 losetas"');
  });
});

describe("game.tsx", () => {
  it("en el servidor sale con 20 losetas, sus botones y la jugada dicha en una frase", () => {
    const html = renderToStaticMarkup(<Game />);
    expect(html).toContain('aria-label="Tablero con 20 losetas"');
    expect(html).toMatch(/<p role="status">Jugada 19 de 71: (Rojo|Azul) puso la loseta [A-X]/);
    for (const label of ["Jugada siguiente", "Reproducir", "Reiniciar", "Otra partida"]) expect(html).toContain(`>${label}</button>`);
    expect(html).toMatch(/Rojo: le quedan \d fichas/);
  });
});

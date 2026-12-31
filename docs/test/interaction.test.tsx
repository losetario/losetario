// La guía «Girar y hacer clic»: lo que su texto promete, comprobado.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { drawnAt, elementAt, rotateEdges, shapeOf, tileById, toTurn, type TileId, type Turn } from "losetario";
import BoardClick, { boardPoint } from "../src/examples/guides/interaction/board-click";
import TurnButton from "../src/examples/guides/interaction/turn-button";
import Highlight from "../src/examples/guides/interaction/highlight";

describe("turn-button.tsx", () => {
  it("toTurn deja la suma en uno de los cuatro giros", () => {
    expect([0, 90, 180, 270].map((turn) => toTurn(turn + 90))).toEqual([90, 180, 270, 0]);
  });

  it("parte sin girar, con el nombre de sus cuatro lados", () => {
    const html = renderToStaticMarkup(<TurnButton />);
    expect(html).toContain("Norte: ciudad. Este: camino. Sur: campo. Oeste: camino.");
    expect(html).toContain(">Girar 90° a la derecha</button>");
  });
});

describe("board-click.tsx", () => {
  // El tablero mide 3 × 2 casillas y 4 unidades de sombra: 304 × 204.
  const box = { left: 10, top: 20, width: 304, height: 204 };

  it("pasa un clic a su casilla y al punto dentro de la loseta", () => {
    const point = boardPoint(10 + 250, 20 + 130, box)!;
    expect([point.column, point.row]).toEqual([2, 1]);
    expect(point.x).toBeCloseTo(50, 9);
    expect(point.y).toBeCloseTo(30, 9);
    expect(boardPoint(10, 20, box)).toEqual({ column: 0, row: 0, x: 0, y: 0 });
  });

  it("la cuenta no depende del tamaño con que se ve", () => {
    const half = { left: 0, top: 0, width: 152, height: 102 };
    const point = boardPoint(125, 65, half)!;
    expect([point.column, point.row]).toEqual([2, 1]);
    expect(point.x).toBeCloseTo(50, 9);
    expect(point.y).toBeCloseTo(30, 9);
  });

  it("un clic en el margen de la sombra, o fuera, no elige nada", () => {
    expect(boardPoint(10 + 302, 20 + 50, box)).toBeNull();
    expect(boardPoint(10 + 50, 20 + 202, box)).toBeNull();
    expect(boardPoint(0, 0, box)).toBeNull();
  });

  it("los lados del tablero calzan", () => {
    const board: [TileId, Turn][][] = [
      [["W", 90], ["H", 180], ["V", 180]],
      [["X", 270], ["L", 0], ["J", 90]],
    ];
    const edges = board.map((row) => row.map(([id, turn]) => rotateEdges(tileById(id).edges, turn)));
    edges.forEach((row, y) =>
      row.forEach((e, x) => {
        if (x > 0) expect(row[x - 1][1]).toBe(e[3]);
        if (y > 0) expect(edges[y - 1][x][2]).toBe(e[0]);
      }),
    );
    const html = renderToStaticMarkup(<BoardClick />);
    for (const [id, turn] of board.flat()) expect(html).toContain(`loseta ${id} girada ${turn}°`);
  });

  it("cada casilla es un botón con nombre, y el centro de cada una tiene etiqueta", () => {
    const html = renderToStaticMarkup(<BoardClick />);
    expect(html.match(/role="button" tabindex="0"/g)?.length).toBe(6);
    expect(html).toContain('aria-label="Casilla (3, 2): loseta J girada 90°"');
    for (const [id, turn] of [["W", 90], ["H", 180], ["V", 180], ["X", 270], ["L", 0], ["J", 90]] as [TileId, Turn][]) {
      const label = elementAt(id, turn, 50, 50);
      expect(label, `${id} ${turn}°`).toMatch(/^[CRFM]\d+$/);
      expect(shapeOf(id, label!), `silueta de ${label} en ${id}`).not.toBeNull();
    }
  });
});

describe("lo construido bajo el clic", () => {
  it("la plaza de un cruce es algo construido, y el suelo de abajo cambia con el punto exacto", () => {
    // Por eso el ejemplo pregunta también a drawnAt: sobre la plaza, elementAt
    // responde con el camino o el campo más cercano.
    const around: [number, number][] = [[50, 50], [50, 49.5], [49.9, 49.9]];
    for (const [x, y] of around) expect(drawnAt("L", 0, x, y), `${x},${y}`).toBe("block");
    expect(new Set(around.map(([x, y]) => elementAt("L", 0, x, y))).size).toBeGreaterThan(1);
  });

  it("un punto de puro camino no es algo construido", () => {
    expect(drawnAt("L", 0, 50, 85)).toBe("road");
    expect(elementAt("L", 0, 50, 85)).toBe("R3");
  });
});

describe("highlight.tsx", () => {
  it("dibuja la silueta de la ciudad, girada con la loseta", () => {
    const html = renderToStaticMarkup(<Highlight />);
    expect(html).toContain('transform="rotate(90 50 50)"');
    expect(html).toContain(`d="${shapeOf("N", "C1")}"`);
  });

  it("con una etiqueta que la loseta no tiene, shapeOf da null", () => {
    expect(shapeOf("N", "R1")).toBeNull();
  });
});

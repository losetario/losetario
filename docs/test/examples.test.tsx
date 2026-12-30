// Todos los ejemplos vivos de src/examples, dibujados como los dibuja el build.
//
// Cada .tsx de src/examples es un ejemplo: la página lo dibuja y muestra su
// código tal cual. Esta prueba los recorre todos y falla si alguno:
//
//   - lanza al dibujarse,
//   - deja «undefined», «null» o «NaN» escritos en el HTML (una etiqueta mal
//     escrita deja un <pre>null</pre> sin avisar),
//   - no trae ningún <svg> con ancho y alto (un <img> con un SVG en data:
//     también cuenta: es lo que muestra la guía de SVG como texto).
//
// Después vienen pruebas propias de algunos ejemplos: lo que su texto promete.
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { anchorOf, BASE_TILES, figureBox, layoutOf, poseOf, rotateEdges, tileById, TURNS } from "losetario";
import { ENVELOPE, ENVELOPE_GRID, depthOf, templateSvg } from "../src/components/guides/envelope";
import { countShifted } from "../src/components/how/ScaleTable";
import { measure } from "../src/components/guides/MarkupWeight";
import * as tools from "../../packages/tiles/tools/envelope";

const modules = import.meta.glob<{ default: ComponentType }>("../src/examples/**/*.tsx", { eager: true });

/** Los <svg> del HTML, y los que van dentro de un <img src="data:image/svg+xml,…">. */
function svgTags(html: string): string[] {
  const inline = [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
  const fromImg = [...html.matchAll(/<img\b[^>]*src="data:image\/svg\+xml[^,]*,([^"]+)"/g)].map((m) => {
    const svg = decodeURIComponent(m[1].replace(/&amp;/g, "&"));
    return svg.match(/<svg\b[^>]*>/)?.[0] ?? "";
  });
  return [...inline, ...fromImg];
}

describe("ejemplos vivos", () => {
  const entries = Object.entries(modules);

  it("hay ejemplos que revisar", () => {
    expect(entries.length).toBeGreaterThan(10);
  });

  for (const [path, mod] of entries) {
    it(`${path.replace("../src/examples/", "")} se dibuja limpio`, () => {
      expect(typeof mod.default, "exporta un componente por defecto").toBe("function");
      const Example = mod.default;
      const html = renderToStaticMarkup(<Example />);
      // El texto visible y los atributos, sin las etiquetas.
      expect(html).not.toMatch(/>[^<]*\b(undefined|null|NaN)\b[^<]*</);
      expect(html).not.toMatch(/="[^"]*\b(undefined|NaN)\b[^"]*"/);
      const tags = svgTags(html);
      expect(tags.length, "trae al menos un <svg>").toBeGreaterThan(0);
      expect(
        tags.some((tag) => /\swidth="[\d.]+"/.test(tag) && /\sheight="[\d.]+"/.test(tag)),
        "algún <svg> trae width y height",
      ).toBe(true);
    });
  }
});

describe("lo que prometen los ejemplos", () => {
  it("el tablero entero calza: ciudad con ciudad, camino con camino, campo con campo", async () => {
    const { BOARD } = await import("../src/examples/guides/whole-board/board");
    const edges = BOARD.map((row) => row.map(([id, turn]) => rotateEdges(tileById(id).edges, turn)));
    edges.forEach((row, y) =>
      row.forEach((e, x) => {
        if (x > 0) expect(row[x - 1][1], `(${x}, ${y}) con su vecina del oeste`).toBe(e[3]);
        if (y > 0) expect(edges[y - 1][x][2], `(${x}, ${y}) con su vecina del norte`).toBe(e[0]);
      }),
    );
  });

  it("la envolvente del sitio es la misma de tools/envelope.ts", () => {
    expect(ENVELOPE).toEqual(tools.ENVELOPE);
    expect(ENVELOPE_GRID).toEqual(tools.ENVELOPE_GRID);
  });

  it("las plantillas que se bajan traen xmlns y ningún var(", () => {
    for (const pose of ["standing", "lying"] as const) {
      const svg = templateSvg(pose);
      expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      expect(svg).not.toContain("var(");
    }
  });

  it("las figuras de los ejemplos caben en su envolvente, con su trazo", () => {
    // El rombo de pie: sus cuatro vértices, a media celda o más del borde (el trazo mide 1).
    const rombo: [number, number][] = [
      [21.5, 5.5],
      [32.5, 23.5],
      [21.5, 41.5],
      [10.5, 23.5],
    ];
    for (const [x, y] of rombo) expect(depthOf(ENVELOPE.standing, x, y), `rombo (${x}, ${y})`).toBeGreaterThanOrEqual(0.5);
    // El disco acostado: la elipse de centro (20, 20) y radios 15,5 y 7.
    for (let k = 0; k < 360; k++) {
      const t = (k / 360) * 2 * Math.PI;
      expect(depthOf(ENVELOPE.lying, 20 + 15.5 * Math.cos(t), 20 + 7 * Math.sin(t)), `disco a ${k}°`).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("la caja de una ficha tiene la proporción de la plantilla", () => {
    for (const t of BASE_TILES)
      for (const turn of TURNS)
        for (const label of new Set(layoutOf(t.id, turn).flat())) {
          const anchor = anchorOf(t.id, turn, label);
          if (!anchor) continue;
          const pose = poseOf(label);
          const box = figureBox(anchor, pose);
          const [w, h] = ENVELOPE_GRID[pose];
          expect(box.width / box.height, `${t.id} ${turn}° ${label}`).toBeCloseTo(w / h, 9);
        }
  });

  it("el puntero pasa de píxeles a unidades de la loseta", async () => {
    const { tilePoint } = await import("../src/examples/guides/under-the-pointer/pointer");
    const box = { left: 10, top: 20, width: 224, height: 224 };
    expect(tilePoint(10, 20, box)).toEqual({ x: -4, y: -4 });
    expect(tilePoint(10 + 8, 20 + 8, box)).toEqual({ x: 0, y: 0 });
    expect(tilePoint(10 + 216, 20 + 216, box)).toEqual({ x: 104, y: 104 });
  });

  it("con la caja tal cual, ninguna se corre", () => {
    const { total, shifted } = countShifted(1);
    expect(total).toBeGreaterThan(0);
    expect(shifted).toBe(0);
  });

  it("el peso del marcado baja de full a mini y de mini a micro", () => {
    const [full, mini, micro] = measure();
    expect(full.bytes).toBeGreaterThan(mini.bytes);
    expect(mini.bytes).toBeGreaterThan(micro.bytes);
  });
});

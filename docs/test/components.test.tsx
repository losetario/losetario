// Las piezas del sitio, dibujadas como las dibuja el build.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Spots, { spotLabels } from "../src/components/Spots";
import Tile from "../src/components/Tile";
import TileFigure from "../src/components/TileFigure";
import TileStrip from "../src/components/TileStrip";
import { uid } from "../src/lib/uid";

const clean = (html: string) => {
  expect(html).not.toMatch(/>(null|undefined|NaN)</);
  expect(html).not.toMatch(/="(NaN|undefined)"/);
};

describe("piezas", () => {
  it("uid no se repite", () => {
    const ids = new Set(Array.from({ length: 50 }, () => uid()));
    expect(ids.size).toBe(50);
  });

  it("Tile: con label es imagen; con «auto» se nombra en su giro; sin label es decorativa", () => {
    const named = renderToStaticMarkup(<Tile id="D" turn={90} label="auto" />);
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="Ciudad al este, camino de norte a sur"');
    const plain = renderToStaticMarkup(<Tile id="D" />);
    expect(plain).toContain('aria-hidden="true"');
    expect(plain).toMatch(/width="96" height="96"/);
    clean(named);
  });

  it("Tile: el tema fijo envuelve la loseta en su clase", () => {
    expect(renderToStaticMarkup(<Tile id="E" theme="night" />)).toMatch(/^<span class="tile-theme-night"><svg/);
  });

  it("dos Tile iguales no comparten ids", () => {
    const html = renderToStaticMarkup(<><Tile id="D" /><Tile id="D" /></>);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("TileStrip: una sola imagen con ancho y alto", () => {
    const html = renderToStaticMarkup(<TileStrip label="Franja" height={100} />);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toMatch(/width="\d+" height="100"/);
    clean(html);
  });

  it("TileFigure: las losetas son decorativas y la leyenda va en figcaption", () => {
    const html = renderToStaticMarkup(<TileFigure caption="La D girada" items={[{ id: "D", note: "0°" }, { id: "D", turn: 90, note: "90°" }]} />);
    expect(html).not.toContain('role="img"');
    expect(html).toContain("<figcaption>La D girada</figcaption>");
    clean(html);
  });

  it("Spots: una figura por ancla, sin el caserío X0", () => {
    expect(spotLabels("L", 0)).not.toContain("X0");
    const html = renderToStaticMarkup(<Spots id="D" names="text" label="auto" />);
    expect(html.match(/class="lamina-ficha"/g)).toHaveLength(spotLabels("D", 0).length);
    expect(html).toContain("Anclas: C2, F3, R1, F4");
    clean(html);
  });
});

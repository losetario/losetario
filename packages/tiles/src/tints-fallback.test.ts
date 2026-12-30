import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Si algún día fields.ts no encuentra un campo que la grilla sí trae (otra
// versión de fields.ts, por ejemplo), la loseta se dibuja igual, sin ese campo.
vi.mock("./fields", () => ({
  fieldPath: () => {
    throw new Error("sin campo");
  },
}));

const { tileById } = await import("./tiles");
const { tintPathOf } = await import("./tints");
const { TileArt } = await import("./TileArt");

describe("tints: si fields.ts lanza", () => {
  it("el campo no se pinta y la loseta se dibuja", () => {
    const t = tileById("D");
    expect(tintPathOf(t, 0, "F3")).toBeNull();
    const svg = renderToStaticMarkup(createElement(TileArt, { t, uid: "u", tints: [{ label: "F3", fill: "#123" }] }));
    expect(svg).not.toContain("#123");
    expect(svg).toBe(renderToStaticMarkup(createElement(TileArt, { t, uid: "u" })));
  });
});

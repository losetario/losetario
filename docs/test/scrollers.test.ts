// Las tablas y los bloques de código que se desplazan reciben el foco.
import { describe, expect, it } from "vitest";
import { focusScrollers } from "../src/lib/scrollers";

describe("focusScrollers", () => {
  it("da tabindex a cada tabla y a cada <pre>, una sola vez", () => {
    expect(focusScrollers('<table><tr></tr></table><pre class="wrap">x</pre>')).toBe('<table tabindex="0"><tr></tr></table><pre tabindex="0" class="wrap">x</pre>');
    expect(focusScrollers('<table tabindex="0"><pre tabindex="0">')).toBe('<table tabindex="0"><pre tabindex="0">');
  });
  it("no toca la tabla de colores, que ya va en su marco con foco", () => {
    expect(focusScrollers('<table class="ref-colores" aria-labelledby="t">')).toBe('<table class="ref-colores" aria-labelledby="t">');
  });
  it("no confunde <tablero> ni <preview>", () => {
    expect(focusScrollers("<tablero><preview>")).toBe("<tablero><preview>");
  });
});

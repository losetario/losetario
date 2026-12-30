// Lo que se le hace al HTML de los .md de la raíz antes de ponerlo en las
// páginas de /project/ (src/components/project/root-doc.ts).
import { describe, expect, it } from "vitest";
import { dropTitle, englishSummary, focusTables, markEnglish, prepare, REPO_BLOB, rewriteLinks, shiftHeadings, spanishPart } from "../src/components/project/root-doc";

describe("dropTitle", () => {
  it("saca el primer h1 si va primero", () => {
    expect(dropTitle('<h1 id="x">De dónde sale <code>losetario</code></h1>\n<p>Hola</p>')).toBe("<p>Hola</p>");
  });
  it("no toca un h1 que no va primero", () => {
    const html = "<p>Antes</p><h1>Título</h1>";
    expect(dropTitle(html)).toBe(html);
  });
});

describe("spanishPart", () => {
  const html = '<p><em>English below.</em></p>\n<h2>Cómo reportar</h2><p>Texto</p>\n<hr>\n<h1 id="security-english">Security (English)</h1><p>Text</p>';

  it("corta en el <hr> que abre la parte en inglés y borra el aviso", () => {
    expect(spanishPart(html)).toBe("<h2>Cómo reportar</h2><p>Texto</p>\n");
  });
  it("sin ese corte, devuelve todo (un <hr> cualquiera no corta)", () => {
    const plain = "<p>Uno</p><hr><h2>Dos</h2><hr /><h1>Tres</h1>";
    expect(spanishPart(plain)).toBe(plain);
  });
  it("acepta <hr /> y un h1 con más texto", () => {
    expect(spanishPart('<p>A</p><hr />\n<h1>Trademarks (English)</h1><p>B</p>')).toBe("<p>A</p>");
  });
});

describe("shiftHeadings", () => {
  it("baja cada título un nivel, sin pasar de h6", () => {
    expect(shiftHeadings('<h2 id="a">A</h2><h3>B</h3><h6>C</h6>', 1)).toBe('<h3 id="a">A</h3><h4>B</h4><h6>C</h6>');
  });
  it("con 0 no cambia nada, y no confunde <header> ni <hr>", () => {
    expect(shiftHeadings("<h2>A</h2>", 0)).toBe("<h2>A</h2>");
    expect(shiftHeadings("<header></header><hr>", 1)).toBe("<header></header><hr>");
  });
});

describe("rewriteLinks", () => {
  it("un .md con página propia va a ella, con su ancla", () => {
    expect(rewriteLinks('<a href="PROVENANCE.md">x</a>')).toBe('<a href="../provenance/">x</a>');
    expect(rewriteLinks('<a href="./SECURITY.md#como">x</a>')).toBe('<a href="../security/#como">x</a>');
    expect(rewriteLinks('<a href="TRADEMARKS.md">x</a>')).toBe('<a href="../brand/">x</a>');
  });
  it("el resto de los relativos va a GitHub", () => {
    expect(rewriteLinks('<a href="LICENSE">x</a>')).toBe(`<a href="${REPO_BLOB}LICENSE">x</a>`);
    expect(rewriteLinks('<a href="CODE_OF_CONDUCT.md">x</a>')).toBe(`<a href="${REPO_BLOB}CODE_OF_CONDUCT.md">x</a>`);
  });
  it("los absolutos, los «#…» y los «/…» quedan como están", () => {
    for (const href of ["https://semver.org/lang/es/", "mailto:a@b.c", "#seccion", "/losetario/"]) {
      expect(rewriteLinks(`<a href="${href}">x</a>`)).toBe(`<a href="${href}">x</a>`);
    }
  });
});

describe("focusTables", () => {
  it("da tabindex a cada tabla, una sola vez", () => {
    expect(focusTables("<table><tr></tr></table><table class=\"x\">")).toBe('<table tabindex="0"><tr></tr></table><table tabindex="0" class="x">');
    expect(focusTables('<table tabindex="0">')).toBe('<table tabindex="0">');
  });
});

describe("englishSummary", () => {
  it("encuentra la cita que empieza con «In English»", () => {
    const html = "<blockquote><p>Otra cita</p></blockquote><blockquote>\n<p><strong>In English, in short.</strong> Text.</p>\n</blockquote>";
    expect(englishSummary(html)).toBe("<p><strong>In English, in short.</strong> Text.</p>");
  });
  it("sin ella, null", () => {
    expect(englishSummary("<blockquote><p>Solo español</p></blockquote>")).toBeNull();
  });
});

describe("markEnglish", () => {
  it("pone lang=\"en\" solo en la cita que empieza con «In English»", () => {
    const html = "<blockquote><p>Otra cita</p></blockquote><blockquote>\n<p><strong>In English, in short.</strong> Text.</p></blockquote>";
    expect(markEnglish(html)).toBe('<blockquote><p>Otra cita</p></blockquote><blockquote lang="en">\n<p><strong>In English, in short.</strong> Text.</p></blockquote>');
  });
  it("no repite lang si ya lo trae", () => {
    const html = '<blockquote lang="en"><p>In English.</p></blockquote>';
    expect(markEnglish(html)).toBe(html);
  });
});

describe("prepare", () => {
  it("hace todo en orden", () => {
    const html = '<h1>Marcas</h1>\n<p><em>English below.</em></p>\n<h2>Uno</h2><p><a href="PROVENANCE.md">aquí</a></p><table></table>\n<hr>\n<h1>Trademarks (English)</h1>';
    expect(prepare(html, { spanishOnly: true, shift: 1 })).toBe('<h3>Uno</h3><p><a href="../provenance/">aquí</a></p><table tabindex="0"></table>\n');
  });
});

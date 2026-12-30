# La palabra «losetario» de la imagen social, pasada a trazos.
#
#   src/assets/wordmark.svg
#
# sharp dibuja <text> con las fuentes instaladas en la máquina, y ahí no está
# Fraunces. Por eso og.png no lleva texto: lleva la palabra ya convertida en
# un <path>, sacada letra por letra del woff2 de @fontsource/fraunces.
#
#   letra ─► contorno (fontTools) ─► se corre a la derecha ─► un solo <path>
#            avance + kerning − 0,01em (el espaciado de los títulos del sitio)
#
# El archivo es fijo: el build lo lee, no lo regenera. Si cambia la versión de
# Fraunces o el espaciado de los títulos, se vuelve a correr a mano:
#
#   pip install fonttools==4.62.1 brotli      (brotli lee el woff2)
#   python3 scripts/wordmark.py               escribe src/assets/wordmark.svg
#   python3 scripts/wordmark.py --check       falla si no está al día
#
# Se corre desde docs/, después de pnpm install.
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

DOCS = Path(__file__).resolve().parent.parent
FONT = DOCS / "node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2"
OUT = DOCS / "src/assets/wordmark.svg"
TEXT = "losetario"
FILL = "#1e3a5f"  # el navy de los títulos de día
TRACKING = -0.01  # letter-spacing de h1-h3 en lamina.css, en em

COMMENT = (
    "«losetario» en Fraunces 600 (SIL Open Font License 1.1), con el espaciado de los "
    "títulos del sitio (-0,01em), pasada a trazos con fontTools desde el woff2 de "
    "@fontsource/fraunces. La usa la imagen social: sharp no tiene la fuente instalada "
    "y así el texto sale igual en cualquier máquina. Generado por scripts/wordmark.py: "
    "no editar a mano."
)


def kern(font, a, b):
    """El kerning entre dos letras, de la tabla GPOS (feature «kern»)."""
    if "GPOS" not in font:
        return 0
    gpos = font["GPOS"].table
    feats = [fr for fr in gpos.FeatureList.FeatureRecord if fr.FeatureTag == "kern"]
    for li in sorted({i for fr in feats for i in fr.Feature.LookupListIndex}):
        lookup = gpos.LookupList.Lookup[li]
        for st in lookup.SubTable:
            if lookup.LookupType == 9:  # extensión: la subtabla real va dentro
                st = st.ExtSubTable
            if getattr(st, "LookupType", 2) != 2 and lookup.LookupType not in (2, 9):
                continue
            if a not in st.Coverage.glyphs:
                continue
            if st.Format == 1:  # pares sueltos
                pairs = st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord
                for pvr in pairs:
                    if pvr.SecondGlyph == b:
                        return getattr(pvr.Value1, "XAdvance", 0) or 0
            elif st.Format == 2:  # por clases
                c1 = st.ClassDef1.classDefs.get(a, 0)
                c2 = st.ClassDef2.classDefs.get(b, 0)
                v = st.Class1Record[c1].Class2Record[c2].Value1
                x = (getattr(v, "XAdvance", 0) or 0) if v else 0
                if x:
                    return x
    return 0


def wordmark():
    font = TTFont(FONT)
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    hmtx = font["hmtx"]
    upm = font["head"].unitsPerEm
    names = [cmap[ord(c)] for c in TEXT]

    pen = SVGPathPen(glyphs)
    bounds = BoundsPen(glyphs)
    x = 0
    for i, name in enumerate(names):
        # La fuente tiene la y hacia arriba y el SVG hacia abajo: se da vuelta.
        t = (1, 0, 0, -1, x, 0)
        glyphs[name].draw(TransformPen(pen, t))
        glyphs[name].draw(TransformPen(bounds, t))
        k = kern(font, name, names[i + 1]) if i + 1 < len(names) else 0
        x += hmtx[name][0] + k + round(upm * TRACKING)

    xmin, ymin, xmax, ymax = bounds.bounds
    vb = f"{round(xmin)} {round(ymin)} {round(xmax - xmin)} {round(ymax - ymin)}"
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">\n'
        f"  <!-- {COMMENT} -->\n"
        f'  <path fill="{FILL}" d="{pen.getCommands()}"/>\n'
        "</svg>\n"
    )


if __name__ == "__main__":
    svg = wordmark()
    if "--check" in sys.argv[1:]:
        if OUT.read_text(encoding="utf-8") != svg:
            sys.exit(f"{OUT.relative_to(DOCS)} no está al día: corre python3 scripts/wordmark.py")
        print(f"{OUT.relative_to(DOCS)} al día")
    else:
        OUT.write_text(svg, encoding="utf-8")
        print(f"escrito {OUT.relative_to(DOCS)}")

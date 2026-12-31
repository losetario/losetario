[Leer en español](https://github.com/losetario/losetario/blob/main/README.es.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://losetario.github.io/losetario/readme/strip-night.svg">
  <img src="https://losetario.github.io/losetario/readme/strip-day.svg" alt="A row of tiles drawn by losetario">
</picture>

# <img src="https://losetario.github.io/losetario/logo.svg" width="40" height="40" alt=""> losetario

SVG + React drawings of the 24 base-game tiles, made with code, for use with the Carcassonne board game.
**Unofficial.** Not an official product, and not affiliated with Hans im Glück.

## Install

```sh
pnpm add losetario
# or
npm i losetario
```

Until 1.0.0 is out, ask for the release candidate: `pnpm add losetario@next`.

React 19 is an optional peer dependency. You need it for the components
(`TileSvg`, `TileArt`, `TileBack`). The data entry points (`losetario/tiles`,
`losetario/spots`, `losetario/fields`, `losetario/palette`) work without it.

## First tile

```tsx
// The first example: one tile, in colour, with its `uid` and an accessible name.
// It is tile D at 160 px, in the day colours.
import { TileSvg, tileById, cssVariables, DAY } from "losetario";

export default function FirstTile() {
  return (
    <>
      <style>{`.tile-glyph { ${cssVariables(DAY)} }`}</style>
      <TileSvg t={tileById("D")} uid="d" size={160} label="City to the north, road from east to west" />
    </>
  );
}
```

`uid` must be unique on the page: it names the tile's clip path.

That file is TSX. It needs a project that compiles JSX (Next.js, Vite) and
React 19 with `react-dom`. In a plain Node script there is no JSX: use
`createElement` and `react-dom/server` instead.

```js
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TileSvg, tileById, inlineColors, DAY } from "losetario";

const svg = renderToStaticMarkup(createElement(TileSvg, { t: tileById("D"), uid: "d", size: 160 }));
console.log(inlineColors(svg, DAY));
```

## What else it does

- **Day and night.** The drawing uses only `--tg-*` CSS variables. Set them
  with `cssVariables(DAY)` or `cssVariables(NIGHT)`.
- **Where each figure goes.** `anchorOf(id, turn, label)` gives the spot for a
  figure on a city, road, field or monastery, for every turn, and `figureBox`
  gives the box to draw it in. A figure that stays inside the envelope (the
  template polygon in the guide «Draw your own figure») covers nothing built
  on the tile; filling the whole box is not enough. The monk stands at the
  door of its church.
- **Three levels of detail.** `full`, `mini` and `micro`. `detailFor(px)`
  picks one from the size the tile is shown at, so a whole board stays light.
- **SVG as text.** Render with `react-dom/server`, and `inlineColors(svg, DAY)`
  writes the colours into the markup: for an `<img>`, an email or an image
  tool, with no stylesheet.
- **Small.** About 200 kB packed, no runtime dependencies. ESM only, with
  types, for Node 22.12 or later.

## Learn more

The documentation is in English and in Spanish. Three things stay in Spanish
only: the project records the site shows as they are (provenance, changelog,
notice), the comments inside a few signatures, and the type comments your
editor shows (`dist/*.d.ts`).

- Site and reference: https://losetario.github.io/losetario/en/
- Questions and bugs (not security): https://github.com/losetario/losetario/issues
- Source: https://github.com/losetario/losetario
- Changes: https://github.com/losetario/losetario/blob/main/CHANGELOG.md
- Errors: every `TilesError` has a stable `code`, and its message ends with
  the address of its page, `https://losetario.github.io/losetario/en/reference/errors/<code>/`

## Where the drawing comes from

Before going public, the drawing had private versions. Version 0.2 was tuned
by measuring images of the game's official art. Version 0.4, the one
published here, was redone from written rules of its own, but it
keeps the parts of 0.2 that PROVENANCE.md lists, including six road strokes
copied unchanged. Some rules were written knowing the result, and some choices
were made by eye after looking at the original tiles. The crossroads houses
were picked to resemble the earlier drawing. Each tile has the same edges and
motifs as the game's, so it can be recognized. It was drawn by an AI model (Claude, by Anthropic). We
commissioned it and made the calls. The full account:
https://github.com/losetario/losetario/blob/main/PROVENANCE.md

The package ships no images or art from the game. It does not draw figures,
only where they go.

## License

GPL-3.0-only, © 2026 Jc Ayala. If you hand it, or a work built from it, to
others, that work must be GPL-3.0 too, and its source must be made available.
Full text: https://github.com/losetario/losetario/blob/main/LICENSE
Credits and third-party material (the 5×5 cell table from Carcassonne Lab):
https://github.com/losetario/losetario/blob/main/NOTICE.md

Carcassonne is a trademark of its owners. losetario is not affiliated with
Hans im Glück. See https://github.com/losetario/losetario/blob/main/TRADEMARKS.md

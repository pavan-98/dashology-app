# The website's Liquid Glass

`/glass.js` puts glass under the site's own buttons (`.button`, `.share-btn`) and its Android / iPhone tab
bars (`.tabs`), with React portals: the pages and `app.js` stay as they are, and without WebGL2, with
reduced motion or without JavaScript the CSS look in `style.css` stays.

- `src/main.tsx`: which elements get glass, and how.
- `src/liquid-glass/`: `engine.ts`, `dom-snapshot.ts`, `glass-layer.tsx` and `glass-lens.tsx` from
  [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (commit `4fe6b2c`, 2026-12-11), copied
  verbatim, with its `LICENSE` (MIT; the notice also heads `glass.js`). To update, copy the newer files
  over them and build.

Build after a change, and commit `glass.js` with it (Vercel serves the repository as it is; this folder
isn't served, see `.vercelignore`):

```sh
cd glass && npm install && npm run build
```

The kit adds its CSS as one `<style>` element, which the Content-Security-Policy in `vercel.json` allows by
its hash. If the kit's CSS changes, the build stops and names the hash to put in `style-src`.

The page has four tab bars that switch together; only those on the screen get a lens (the kit's
lenses don't travel well several at a time), so the others' pills simply move.

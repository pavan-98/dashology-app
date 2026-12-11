# The website's Liquid Glass

`/glass.js` puts glass under the site's own buttons (`.button`, `.share-btn`), the feedback form's chips
and its Android / iPhone tab bars (`.tabs`), with React portals: the pages and `app.js` stay as they are,
and without WebGL2, with reduced motion or without JavaScript the CSS look in `style.css` stays. The big
download buttons turn the page as the download starts (the kit's `sweepPage`: the page leans in, a lime
wave crosses it, and the button says "Download started"), then, once the wave's colour has faded, fade
the page over to that phone's install steps (out to the page's colour under the header, a jump, back in) (`TURNS` in `main.tsx`: the home page's Android or iPhone tab, the update page's
steps). Not behind the wave: the kit ends a turn on any scroll. Without WebGL2, view transitions or with
reduced motion they are plain links, and the page goes to the steps with the same fade (at once under
reduced motion).

- `src/main.tsx`: which elements get glass, and how.
- `src/liquid-glass/`: `engine.ts`, `dom-snapshot.ts`, `glass-layer.tsx`, `glass-lens.tsx` and the page
  turn's `glass-sweep.ts`, `glass-gather.ts`, `glass-wave-model.ts`, `glass-wave-renderer.ts` from
  [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (commit `4fe6b2c`, 2026-12-11), copied
  verbatim, with its `LICENSE` (MIT; the notice also heads `glass.js`). To update, copy the newer files
  over them and build.

Build after a change, and commit `glass.js` with it (Vercel serves the repository as it is; this folder
isn't served, see `.vercelignore`):

```sh
cd glass && npm install && npm run build
```

The kit adds its CSS as `<style>` elements (the glass's, the turn's, and an empty one the turn writes its
rules into), which the Content-Security-Policy in `vercel.json` allows by their hashes. If the kit's CSS
changes, the build stops and names the hash to put in `style-src`.

Tinted glass uses brighter optics than the kit's (`BRIGHT` in `main.tsx`: no top reflection or inner
shading, more light), as the kit's default turns the lime olive on this dark page; `style.css` puts the
lime glow back under the glass.

The page has four tab bars that switch together; only those on the screen get a lens (the kit's
lenses don't travel well several at a time), so the others' pills simply move.

// Builds ../glass.js: `npm install && npm run build` in this folder, then commit glass.js.
//
// The kit puts its CSS into the page as <style> elements; the site's Content-Security-Policy
// (vercel.json) lets them in by their hashes. The build stops when one is not in vercel.json.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

const here = (path) => new URL(path, import.meta.url)
const licence = readFileSync(here('./src/liquid-glass/LICENSE'), 'utf8').trim()

// The kit's CSS that goes into the page as <style> elements: the glass's, the page turn's, and the
// turn's empty one that it writes its rules into.
const css = await build({
  stdin: {
    contents: "export { GLASS_CSS } from './src/liquid-glass/glass-layer'\nexport { SWEEP_CSS } from './src/liquid-glass/glass-sweep'",
    resolveDir: '.',
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
})
const kit = await import(`data:text/javascript;base64,${Buffer.from(css.outputFiles[0].text).toString('base64')}`)
const csp = readFileSync(here('../vercel.json'), 'utf8')
const missing = [kit.GLASS_CSS, kit.SWEEP_CSS, '']
  .map((text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`)
  .filter((hash) => !csp.includes(hash))
if (missing.length) {
  console.error(`vercel.json: add ${missing.join(' ')} to style-src in the Content-Security-Policy (the kit's CSS changed).`)
  process.exit(1)
}

await build({
  entryPoints: ['src/main.tsx'],
  outfile: '../glass.js',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
  banner: {
    js: `/* Dashology's website: Liquid Glass on its buttons, chips and tabs, and the download buttons' page turn. Built from glass/ (see glass/README.md).\n\nLiquid Glass UI, https://github.com/bilalgursen/liquid-glass\n${licence}\n*/`,
  },
  logLevel: 'info',
})

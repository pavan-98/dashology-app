// Builds ../glass.js: `npm install && npm run build` in this folder, then commit glass.js.
//
// The kit puts its CSS into the page as one <style> element; the site's Content-Security-Policy
// (vercel.json) lets it in by its hash. The build stops when that hash is not in vercel.json.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

const here = (path) => new URL(path, import.meta.url)
const licence = readFileSync(here('./src/liquid-glass/LICENSE'), 'utf8').trim()

const css = await build({
  stdin: { contents: "export { GLASS_CSS } from './src/liquid-glass/glass-layer'", resolveDir: '.', loader: 'ts' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  jsx: 'automatic',
})
const { GLASS_CSS } = await import(`data:text/javascript;base64,${Buffer.from(css.outputFiles[0].text).toString('base64')}`)
const hash = `'sha256-${createHash('sha256').update(GLASS_CSS).digest('base64')}'`
const csp = readFileSync(here('../vercel.json'), 'utf8')
if (!csp.includes(hash)) {
  console.error(`vercel.json: add ${hash} to style-src in the Content-Security-Policy (the kit's CSS changed).`)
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
    js: `/* Dashology's website: Liquid Glass on its buttons and tabs. Built from glass/ (see glass/README.md).\n\nLiquid Glass UI, https://github.com/bilalgursen/liquid-glass\n${licence}\n*/`,
  },
  logLevel: 'info',
})

// Liquid Glass on the website's own buttons, chips and tabs, without changing their markup or app.js.
//
// The pages stay plain HTML: this script finds the elements below and puts the kit's glass under
// them through React portals (the glass's canvas becomes a child of the element, which the kit
// calls its host). A download button turns the page (the kit's sweepPage): the page leans in
// towards it while the download starts, a wave of lime crosses the screen, the button says the
// download has started, and the page fades over to that phone's install steps. Without WebGL2, with reduced motion or without JavaScript, the site's own
// CSS look stays and the buttons are plain links. Built into /glass.js by build.mjs; the kit's
// files in liquid-glass/ are copied verbatim from https://github.com/bilalgursen/liquid-glass
// (MIT, see liquid-glass/LICENSE).

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './liquid-glass/glass-layer'
import { GlassLens } from './liquid-glass/glass-lens'
import { SWEEP, sweepFrom, sweepPage, warmSweep } from './liquid-glass/glass-sweep'

// Painted glass that keeps the button's own colour as bright as the flat button was: the kit's top
// reflection and inner shading darken a lime pill to olive on a dark page, so they are off, and
// more light falls on the glass and its rim.
const BRIGHT: GlassOptics = { reflection: 0, inner: 0, light: 1.6, rim: 1.4 }

// Buttons and chips, and the glass each gets: `tinted` paints the glass in the element's own
// colour (the lime buttons, the dark share buttons and chips); `clear` bends the page behind the
// outlined ones. `trigger`: where the pointer is felt, when something lies over the element (a
// chip's radio input covers its label's text).
const GLASS: { selector: string; material: GlassMaterial; tint?: number; trigger?: string }[] = [
  { selector: '.button:not(.ghost)', material: 'tinted' },
  { selector: '.button.ghost', material: 'clear', tint: 0.08 },
  { selector: '.share-btn', material: 'tinted' },
  { selector: '.chips label > span', material: 'tinted', trigger: 'label' },
]

// The Android / iPhone tab bars (app.js keeps them in step through aria-selected).
const TABS = '.tabs[role="tablist"]'

// The download buttons that turn the page, and the install steps the page then goes to, with the
// tab of that phone picked. Behind the wave the button says the download has started; once the
// wave has gone, the page fades over to the steps. (Not behind the wave: the kit ends a turn on any
// scroll.)
const TURNS: { selector: string; to: string; pick?: 'android' | 'ios' }[] = [
  { selector: '#download', to: '#install', pick: 'android' },
  { selector: '#download-ios', to: '#install', pick: 'ios' },
  { selector: '#update-download', to: '#how' },
  { selector: '#alpha-download', to: '#install' },
]
const STARTED = 'Download started'
/** How long the button says so before it reads as before, ms. */
const STARTED_FOR = 6000
/** After the transition, the time the wave's colour takes to fade from the edges (and "Download started" to be read), ms. */
const FADE = 900
/** The fade out of the page and back in again around the jump to the steps, ms. */
const JUMP_OUT = 200
const JUMP_IN = 260
/** A beat before the page goes to the steps, ms; and the longest a turn is waited for. */
const SETTLE = 250
const TURN_AT_MOST = 10000

// The wave: a ring of the site's lime that opens from the button (deep, vivid, light, pale), with
// the numbers the kit's own landing page turns with.
const TURN = {
  from: 'center' as const,
  colors: ['#2E6B14', '#78BE20', '#B5E36B', '#EAF7D4'],
  tune: { edge: 30, tones: 0.15, linger: 0.3 },
}

/** The attribute values of `el` that `read` looks at, again whenever one of `attributes` changes. */
function useAttributes<T>(el: Element, attributes: string[], read: () => T, subtree = false): T {
  const [value, setValue] = useState(read)
  useEffect(() => {
    const mo = new MutationObserver(() => setValue(read))
    mo.observe(el, { attributes: true, attributeFilter: attributes, subtree })
    return () => mo.disconnect()
  }, [el])
  return value
}

/** Whether `el` is on the screen or close to it. */
function useOnScreen(el: Element): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [el])
  return on
}

function ElementGlass({ host, material, tint, trigger }: { host: HTMLElement; material: GlassMaterial; tint?: number; trigger?: string }) {
  // A "Coming soon" button (app.js) is aria-disabled and keeps its flat look.
  const off = useAttributes(host, ['aria-disabled', 'disabled', 'hidden'], () =>
    host.getAttribute('aria-disabled') === 'true' || host.hasAttribute('disabled') || host.hidden,
  )
  return createPortal(
    <GlassLayer material={material} tint={tint} disabled={off} pull={false} trigger={trigger} optics={material === 'tinted' ? BRIGHT : undefined} />,
    host,
  )
}

function TabsGlass({ host }: { host: HTMLElement }) {
  // The page has four of these bars, switched together; the kit's lenses travel well one at a
  // time, so only a bar on the screen has its glass, and the others' pills simply move.
  const onScreen = useOnScreen(host)
  const selected = useAttributes(
    host,
    ['aria-selected'],
    () => host.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'),
    true,
  )
  return (
    <>
      {createPortal(<GlassLens value={selected?.dataset.pick ?? null} disabled={!onScreen} />, host)}
      {/* The flat pill of the selected tab: the lens takes its colour and corners, and settles into it. */}
      {selected && createPortal(<span aria-hidden data-glass-highlight="" className="glass-highlight" />, selected)}
    </>
  )
}

function Glass() {
  const hosts = GLASS.flatMap(({ selector, ...glass }) =>
    [...document.querySelectorAll<HTMLElement>(selector)].map((host) => ({ host, ...glass })),
  )
  const tabs = [...document.querySelectorAll<HTMLElement>(TABS)]
  return (
    <>
      {hosts.map(({ host, ...glass }, i) => (
        <ElementGlass key={`g${i}`} host={host} {...glass} />
      ))}
      {tabs.map((host, i) => (
        <TabsGlass key={`t${i}`} host={host} />
      ))}
    </>
  )
}

/** A chip's colour changes with its radio, which the glass is not told of: tell it. */
function followChips() {
  const measure = (form: Element) => {
    for (const chip of form.querySelectorAll('.chips label > span')) chip.dispatchEvent(new Event('glass-measure'))
  }
  for (const form of document.querySelectorAll('form')) {
    if (!form.querySelector('.chips')) continue
    form.addEventListener('change', () => measure(form))
    // app.js resets the form after sending; the radios change after the event.
    form.addEventListener('reset', () => setTimeout(() => measure(form)))
  }
}

/**
 * Calls `then` once the page turn on the screen has ended and its colour has gone. The kit ends its
 * transition as soon as the wave's front has left the screen (`data-sweep` on <html> goes); the
 * colour it leaves on the edges fades over about `FADE` ms more. (Its canvas, on top of everything
 * at `z-index: 2147483000`, stays a few seconds longer, clear: waiting for it to go was a pause in
 * which nothing moved. If it goes sooner, that is the end.)
 */
function afterTurn(then: () => void) {
  const html = document.documentElement
  const isWave = (n: Node) => n instanceof HTMLCanvasElement && n.style.zIndex === '2147483000'
  let wave = [...document.body.children].find(isWave) ?? null
  let seen = html.hasAttribute('data-sweep')
  let done = false
  let faded = 0
  const finish = (after: number) => {
    if (done) return
    done = true
    mo.disconnect()
    clearTimeout(limit)
    clearTimeout(faded)
    setTimeout(then, after)
  }
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'attributes') {
        if (html.hasAttribute('data-sweep')) seen = true
        else if (seen && !faded) faded = window.setTimeout(() => finish(0), FADE)
        continue
      }
      for (const n of r.addedNodes) if (isWave(n)) wave = n as HTMLCanvasElement
      for (const n of r.removedNodes) if (n === wave) finish(SETTLE)
    }
  })
  mo.observe(document.body, { childList: true })
  mo.observe(html, { attributes: true, attributeFilter: ['data-sweep'] })
  const limit = setTimeout(() => finish(0), TURN_AT_MOST)
}

/**
 * Goes to `el` without running through the page in between: the page fades to its own colour
 * (under the header, which stays), `first` is done and the page is moved there, and it fades back.
 * At once under reduced motion.
 */
function jumpTo(el: HTMLElement, first: () => void) {
  const go = () => {
    first()
    el.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
  const veil = document.createElement('div')
  veil.className = 'glass-veil'
  document.body.append(veil)
  const fade = (from: number, to: number, ms: number) =>
    veil.animate({ opacity: [from, to] }, { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).finished
  fade(0, 1, JUMP_OUT)
    .then(() => {
      go()
      return fade(1, 0, JUMP_IN)
    })
    .catch(go)
    .finally(() => veil.remove())
}

/** The download buttons: the page turns as the download starts, then goes to the install steps. */
function setUpTurns() {
  let warmed = false
  for (const { selector, to, pick } of TURNS) {
    const button = document.querySelector<HTMLAnchorElement>(selector)
    const steps = document.querySelector<HTMLElement>(to)
    if (!button) continue
    // The wave's programs and the first picture of the page are made ahead, while the page is idle.
    if (!warmed) {
      warmed = true
      setTimeout(() => warmSweep(button, TURN.from), SWEEP.warm)
    }
    let restore = 0
    /** To the install steps of that phone, unless the rider has scrolled away meanwhile. */
    const toSteps = (from: number) => {
      if (!steps || Math.abs(scrollY - from) > 40) return
      // The tab is picked out of sight: app.js moves the page to keep a picked tab in its place.
      jumpTo(steps, () => {
        if (pick) steps.querySelector<HTMLElement>(`[data-pick="${pick}"]`)?.click()
      })
    }
    button.addEventListener('click', (e) => {
      const href = button.getAttribute('href')
      if (!href || button.getAttribute('aria-disabled') === 'true') return
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const from = scrollY
      // app.js writes the label (the version); it is put back as it was.
      const label = button.querySelector('span[id$="-label"]')
      // The page leans in for as long as the kit's lean takes; the download starts at once.
      const work = new Promise((leaned) => setTimeout(leaned, SWEEP.gather))
      const played = sweepPage({
        ...sweepFrom(button, TURN.from),
        colors: TURN.colors,
        tune: TURN.tune,
        work,
        change: () => {
          if (!label) return
          const was = label.getAttribute('data-was') ?? label.textContent ?? ''
          label.setAttribute('data-was', was)
          label.textContent = STARTED
          clearTimeout(restore)
          restore = window.setTimeout(() => {
            label.textContent = was
            label.removeAttribute('data-was')
          }, STARTED_FOR)
        },
      })
      if (played) {
        e.preventDefault()
        location.assign(href)
        afterTurn(() => toSteps(from))
      } else {
        // Nothing plays (reduced motion, no WebGL, no view transitions): the link downloads as it
        // always did, and the page goes to the steps.
        setTimeout(() => toSteps(from), SETTLE)
      }
    })
  }
}

function start() {
  // The kit reads the page's theme from this class; the site is dark only.
  document.documentElement.classList.add('dark')
  for (const { selector } of GLASS) for (const el of document.querySelectorAll(selector)) el.setAttribute('data-glass-host', '')
  for (const el of document.querySelectorAll(TABS)) el.setAttribute('data-glass-host', '')
  // The page turns under the sticky header, which stays as it is.
  document.querySelector('header.top')?.setAttribute('data-sweep-above', '')
  const root = document.createElement('div')
  root.hidden = true
  root.id = 'glass-root'
  document.body.append(root)
  createRoot(root).render(<Glass />)
  followChips()
  setUpTurns()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
else start()

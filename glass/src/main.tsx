// Liquid Glass on the website's own buttons and tabs, without changing their markup or app.js.
//
// The pages stay plain HTML: this script finds the elements below and puts the kit's glass under
// them through React portals (the glass's canvas becomes a child of the element, which the kit
// calls its host). Without WebGL2, with reduced motion or without JavaScript, the site's own CSS
// look stays. Built into /glass.js by build.mjs; the kit's files in liquid-glass/ are copied
// verbatim from https://github.com/bilalgursen/liquid-glass (MIT, see liquid-glass/LICENSE).

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { GlassLayer, type GlassMaterial } from './liquid-glass/glass-layer'
import { GlassLens } from './liquid-glass/glass-lens'

// Buttons, and the glass each gets: `tinted` paints the glass in the button's own colour (the lime
// buttons, the share buttons on the dark surface); `clear` bends the page behind the outlined ones.
const BUTTONS: { selector: string; material: GlassMaterial; tint?: number }[] = [
  { selector: '.button:not(.ghost)', material: 'tinted' },
  { selector: '.button.ghost', material: 'clear', tint: 0.08 },
  { selector: '.share-btn', material: 'tinted' },
]

// The Android / iPhone tab bars (app.js keeps them in step through aria-selected).
const TABS = '.tabs[role="tablist"]'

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

function ButtonGlass({ host, material, tint }: { host: HTMLElement; material: GlassMaterial; tint?: number }) {
  // A "Coming soon" button (app.js) is aria-disabled and keeps its flat look.
  const off = useAttributes(host, ['aria-disabled', 'disabled', 'hidden'], () =>
    host.getAttribute('aria-disabled') === 'true' || host.hasAttribute('disabled') || host.hidden,
  )
  return createPortal(<GlassLayer material={material} tint={tint} disabled={off} pull={false} />, host)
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
  const buttons = BUTTONS.flatMap(({ selector, material, tint }) =>
    [...document.querySelectorAll<HTMLElement>(selector)].map((host) => ({ host, material, tint })),
  )
  const tabs = [...document.querySelectorAll<HTMLElement>(TABS)]
  return (
    <>
      {buttons.map(({ host, material, tint }, i) => (
        <ButtonGlass key={`b${i}`} host={host} material={material} tint={tint} />
      ))}
      {tabs.map((host, i) => (
        <TabsGlass key={`t${i}`} host={host} />
      ))}
    </>
  )
}

function start() {
  // The kit reads the page's theme from this class; the site is dark only.
  document.documentElement.classList.add('dark')
  for (const { selector } of BUTTONS) for (const el of document.querySelectorAll(selector)) el.setAttribute('data-glass-host', '')
  for (const el of document.querySelectorAll(TABS)) el.setAttribute('data-glass-host', '')
  const root = document.createElement('div')
  root.hidden = true
  root.id = 'glass-root'
  document.body.append(root)
  createRoot(root).render(<Glass />)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
else start()

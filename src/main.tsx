import React, { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import scripts from './scripts.json'
import { LegacyPage, WorkspaceForm } from './LegacyPage'
import './legacy.css'
import './styles.css'
import './presentation.css'

declare global {
  interface Window {
    renderMayurPage: (html: string) => void
    getMayurFormBackground?: () => { html: string; route: string; home: boolean; title: string }
  }
}

function closeWorkspaceForm() {
  const dialog = document.getElementById('workspaceFormDialog') as HTMLDialogElement
  const cancel = dialog.querySelector<HTMLButtonElement>('.fbar [data-act="go"], .fbar [data-act="dTab"]')
  cancel?.click()
}

type Position = { x: number; y: number }
function useMovableAssistant() {
  useEffect(() => {
    const fab = document.getElementById('fab')!
    const panel = document.getElementById('aiPanel')!
    const positions: Record<string, Position> = {}
    try { Object.assign(positions, JSON.parse(localStorage.getItem('mayur-ai-positions') || '{}')) } catch { /* Use default placement. */ }
    const place = (element: HTMLElement, position: Position) => {
      const rect = element.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = Math.max(8, Math.min(position.x, window.innerWidth - rect.width - 8))
      const y = Math.max(8, Math.min(position.y, window.innerHeight - rect.height - 8))
      element.style.left = x + 'px'
      element.style.top = y + 'px'
      element.style.right = 'auto'
      element.style.bottom = 'auto'
      positions[element.id] = { x, y }
    }
    const save = () => {
      try { localStorage.setItem('mayur-ai-positions', JSON.stringify(positions)) } catch { /* Placement remains available for this visit. */ }
    }
    const restore = () => {
      for (const element of [fab, panel]) if (positions[element.id]) place(element, positions[element.id])
    }
    let drag: { element: HTMLElement; pointer: number; x: number; y: number; left: number; top: number; moved: boolean } | null = null
    let suppressClick = false
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      const target = event.target as Element
      const element = target.closest('#fab') ? fab : target.closest('#aiPanel > header') ? panel : null
      if (!element || (element === panel && target.closest('button:not(.ai-move-handle)'))) return
      const rect = element.getBoundingClientRect()
      drag = { element, pointer: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false }
      ;(event.currentTarget as Document).addEventListener('pointercancel', up)
    }
    const move = (event: PointerEvent) => {
      if (!drag || drag.pointer !== event.pointerId) return
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 6) return
      drag.moved = true
      event.preventDefault()
      drag.element.classList.add('ai-dragging')
      place(drag.element, { x: drag.left + dx, y: drag.top + dy })
    }
    const up = () => {
      if (!drag) return
      if (drag.moved) {
        drag.element.classList.remove('ai-dragging')
        suppressClick = true
        window.setTimeout(() => { suppressClick = false }, 0)
        save()
      }
      drag = null
      document.removeEventListener('pointercancel', up)
    }
    const click = (event: MouseEvent) => {
      if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); suppressClick = false }
    }
    const key = (event: KeyboardEvent) => {
      const target = event.target as Element
      const element = target.closest('#fab') ? fab : target.closest('.ai-move-handle') ? panel : null
      if (!element || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
      event.preventDefault()
      const rect = element.getBoundingClientRect(), step = event.shiftKey ? 40 : 12
      place(element, { x: rect.left + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0),
        y: rect.top + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0) })
      save()
    }
    const observer = new MutationObserver(restore)
    observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] })
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointermove', move, { passive: false })
    document.addEventListener('pointerup', up)
    document.addEventListener('click', click, true)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', restore)
    restore()
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
      document.removeEventListener('pointercancel', up)
      document.removeEventListener('click', click, true)
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', restore)
    }
  }, [])
}

function AppShell() {
  useMovableAssistant()
  useEffect(() => {
    let cancelled = false
    async function boot() {
      for (const src of scripts) {
        if (cancelled) return
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script')
          script.src = src
          script.onload = () => resolve()
          script.onerror = () => reject(new Error('Could not load ' + src))
          document.body.appendChild(script)
        })
      }
    }
    void boot().catch(error => {
      const main = document.getElementById('main')
      if (main) main.textContent = 'App could not start. Please reload.'
      console.error(error)
    })
    return () => { cancelled = true }
  }, [])
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <section id="login" hidden />
    <aside id="side" className="shadow-lg">
      <img id="logo" src="/brand/logo.svg" data-icon="/brand/icon.svg" alt="AMPS Mayur Masale, since 1980" width="400" height="280" />
      <div className="sidebar-caption" aria-hidden="true">Workspace navigation</div>
      <nav id="nav" aria-label="Pages" />
    </aside>
    <div id="shade" data-act="menu" />
    <div id="wrap">
      <header id="top" className="shadow-sm">
        <button className="ico" id="menuBtn" data-act="menu" aria-label="Open menu" />
        <div className="header-heading">
          <span className="header-kicker">Mayur Masale <span className="header-workspace"><span aria-hidden="true">/</span> ERP workspace</span></span>
          <h1 id="title">Dashboard</h1>
        </div>
        <div id="topr" />
      </header>
      <div id="mode" />
      <main id="main" tabIndex={-1} />
    </div>
    <nav id="bnav" aria-label="Main menu" />
    <button id="fab" data-act="aiOpen" aria-label="Ask AI. Drag or use arrow keys to move." title="Ask AI · Drag to move" />
    <section id="aiPanel" hidden aria-label="AI assistant" />
    <dialog id="dlg" />
    <dialog id="workspaceFormDialog" aria-labelledby="workspaceFormTitle" onCancel={event => {
      event.preventDefault()
      closeWorkspaceForm()
    }} />
    <div id="toast" role="status" aria-live="polite" />
    <div id="ssp" hidden />
  </>
}

flushSync(() => createRoot(document.getElementById('root')!).render(<AppShell />))
// The legacy workflow engine owns dialogs and form state. React owns the page tree.
const pageRoot = createRoot(document.getElementById('main')!)
let revision = 0
let previousPage = { html: '', route: 'orders', home: false, title: 'Orders' }
window.renderMayurPage = html => {
  const route = location.hash.slice(1) || 'home'
  const home = route === 'home'
  const isForm = html.includes('class="form"') && (route === 'order' || route === 'dispatch')
  const dialog = document.getElementById('workspaceFormDialog') as HTMLDialogElement
  const titleElement = document.getElementById('title')!
  const title = titleElement.textContent || 'Form'
  if (isForm) {
    const formTitle = route === 'dispatch' ? 'Dispatch details' : title
    if (!previousPage.html && window.getMayurFormBackground) previousPage = window.getMayurFormBackground()
    if (previousPage.html) titleElement.textContent = previousPage.title
    flushSync(() => pageRoot.render(<React.Fragment key={++revision}>
      <LegacyPage html={previousPage.html} route={previousPage.route} home={previousPage.home} />
      <WorkspaceForm html={html} title={formTitle} onClose={closeWorkspaceForm} />
    </React.Fragment>))
    if (!dialog.open) dialog.showModal()
  } else {
    if (dialog.open) dialog.close()
    previousPage = { html, route, home, title }
    flushSync(() => pageRoot.render(<LegacyPage key={++revision} html={html} route={route} home={home} />))
  }
}

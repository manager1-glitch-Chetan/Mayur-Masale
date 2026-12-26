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

function AppShell() {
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
    <button id="fab" data-act="aiOpen" aria-label="Ask AI" title="Ask AI" />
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

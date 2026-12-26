import React, { useMemo, type ReactNode } from 'react'
import { FormOverview } from './FormOverview'

const names: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly',
  maxlength: 'maxLength', minlength: 'minLength', autocomplete: 'autoComplete',
  autocapitalize: 'autoCapitalize', inputmode: 'inputMode', autofocus: 'autoFocus', colspan: 'colSpan',
  rowspan: 'rowSpan', srcset: 'srcSet', 'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin',
  'fill-rule': 'fillRule', 'clip-rule': 'clipRule', 'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity', 'text-anchor': 'textAnchor',
}
const booleans = new Set(['disabled', 'required', 'multiple', 'hidden', 'readonly', 'checked', 'autofocus', 'selected', 'open'])
function cssObject(value: string): React.CSSProperties {
  const style: Record<string, string> = {}
  for (const part of value.split(';')) {
    const colon = part.indexOf(':')
    if (colon < 0) continue
    const raw = part.slice(0, colon).trim()
    const key = raw.startsWith('--') ? raw : raw.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    if (key) style[key] = part.slice(colon + 1).trim()
  }
  return style as React.CSSProperties
}
function toReact(node: Node, index: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node instanceof Element)) return null
  const tag = node.localName
  const props: Record<string, unknown> = { key: index }
  for (const attr of Array.from(node.attributes)) {
    const name = attr.name
    if (name.startsWith('on')) continue
    if (name === 'style') { props.style = cssObject(attr.value); continue }
    if (name === 'value' && tag === 'input') { props.defaultValue = attr.value; continue }
    if (name === 'checked' && tag === 'input') { props.defaultChecked = true; continue }
    if (name === 'selected' && tag === 'option') continue
    if (name === 'value' && tag === 'select') { props.defaultValue = attr.value; continue }
    props[names[name] || name] = booleans.has(name) ? true : attr.value
  }
  if (tag === 'textarea') {
    props.defaultValue = node.textContent || ''
    return React.createElement(tag, props)
  }
  if (tag === 'select') {
    const selected = node.querySelector('option[selected]') as HTMLOptionElement | null
    if (selected) props.defaultValue = selected.value
  }
  if (['input','img','br','hr','area','base','col','embed','link','meta','source','track','wbr'].includes(tag))
    return React.createElement(tag, props)
  return React.createElement(tag, props, Array.from(node.childNodes, toReact))
}

function DashboardBanner() {
  const date = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date())
  return <section className="dashboard-banner relative mb-5 overflow-hidden rounded-2xl px-5 py-6 text-white sm:px-8 sm:py-8">
    <div className="relative z-10 max-w-2xl">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
        <span className="h-2 w-2 rounded-full bg-amber-300" /> MAYUR ORDER DESK
      </div>
      <h2 className="text-2xl font-bold sm:text-3xl">Business overview</h2>
      <p className="mt-1 text-sm text-amber-50 sm:text-base">Track orders, dispatches and daily activity in one place.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <a href="#orders" className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-red-800 no-underline shadow-sm">View orders <span aria-hidden="true">→</span></a>
        <span className="text-sm text-amber-100">{date}</span>
      </div>
    </div>
    <div className="banner-orbit" aria-hidden="true" />
  </section>
}

const workspacePages: Record<string, { label: string; title: string; description: string; icon: string }> = {
  orders: { label: 'Order management', title: 'Order register', description: 'Find, review and manage customer orders and their progress.', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
  dispatch: { label: 'Logistics', title: 'Dispatch workspace', description: 'Track pending quantities, dispatches and transport details.', icon: 'M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4' },
  excel: { label: 'Billing operations', title: 'Excel & billing', description: 'Prepare billing exports and track upload progress.', icon: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16' },
  whatsapp: { label: 'Customer communication', title: 'WhatsApp workspace', description: 'Manage conversations, templates and campaigns in one place.', icon: 'M4 4h16v12H9l-5 5z' },
  setup: { label: 'Administration', title: 'Workspace settings', description: 'Manage masters, users and workspace preferences.', icon: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6' },
}

function WorkspaceHeading({ page, route }: { page: typeof workspacePages[string]; route: string }) {
  return <section className={`workspace-heading workspace-heading--${route}`} aria-label={page.title}>
    <div className="workspace-heading__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={page.icon} /></svg>
    </div>
    <div className="workspace-heading__text">
      <p>{page.label}</p>
      <h2>{page.title}</h2>
      <span>{page.description}</span>
    </div>
  </section>
}
export function LegacyPage({ html, home }: { html: string; home: boolean }) {
  const nodes = useMemo(() => {
    const template = document.createElement('template')
    template.innerHTML = html
    return Array.from(template.content.childNodes, toReact)
  }, [html])
  const route = location.hash.slice(1)
  const formKind = html.includes('class="form"') && (route === 'order' || route === 'dispatch') ? route : null
  const page = workspacePages[route]
  return <>{home && <DashboardBanner />}{page && !formKind && <WorkspaceHeading page={page} route={route} />}{formKind && <FormOverview kind={formKind} />}{nodes}</>
}

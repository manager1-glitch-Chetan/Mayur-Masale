import { useEffect, useState } from 'react'

function SymbolIcon({ size = 24, name }: { size?: number; name: string }) {
  const paths: Record<string, string> = {
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-6 16-6 16 0',
    boxes: 'M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v10',
    file: 'M6 3h9l4 4v14H6V3Zm9 0v5h4M9 12h7M9 16h7',
    truck: 'M2 6h12v10H2V6Zm12 4h4l4 3v3h-8M8 18a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm13 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
    order: 'M6 4h12v17H6V4Zm3 4h6M9 12h6M9 16h6',
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
const Boxes = (props: { size?: number }) => <SymbolIcon {...props} name="boxes" />
const ClipboardList = (props: { size?: number }) => <SymbolIcon {...props} name="order" />
const FileText = (props: { size?: number }) => <SymbolIcon {...props} name="file" />
const Truck = (props: { size?: number }) => <SymbolIcon {...props} name="truck" />
const UserRound = (props: { size?: number }) => <SymbolIcon {...props} name="user" />

type FormKind = 'order' | 'dispatch'
type Summary = { products: number; quantity: string; reference: string; hint: string; warning: boolean }
const sections = {
  order: [
    { label: 'Party', icon: UserRound },
    { label: 'Products', icon: Boxes },
    { label: 'Remarks', icon: FileText },
  ],
  dispatch: [
    { label: 'Dispatch items', icon: Boxes },
    { label: 'Invoice', icon: FileText },
    { label: 'Transport', icon: Truck },
  ],
}

function readSummary(kind: FormKind): Summary {
  const form = document.querySelector('#main .form')
  if (!form) return { products: 0, quantity: '0', reference: '—', hint: '', warning: false }
  const value = (selector: string) =>
    (form.querySelector(selector) as HTMLInputElement | HTMLSelectElement | null)?.value.trim() || ''
  const dispatchBags = [...form.querySelectorAll<HTMLInputElement>('[data-b^="dp.bags."]')]
  const orderBags = [...form.querySelectorAll<HTMLInputElement>('[data-b^="od.lines."][data-b$=".bags"]')]
  const products = kind === 'order'
    ? [...form.querySelectorAll<HTMLInputElement>('[data-b^="od.lines."][data-b$=".product"]')]
        .filter(input => input.value.trim()).length
    : dispatchBags.filter(input => Number(input.value) > 0).length
  const overLimit = kind === 'dispatch' && dispatchBags.some(input =>
    input.max !== '' && Number(input.value) > Number(input.max))
  const missingPack = kind === 'order' && orderBags.some(input => {
    const pack = input.dataset.b?.replace(/\.bags$/, '.pack')
    const select = [...form.querySelectorAll<HTMLSelectElement>('select[data-b]')]
      .find(item => item.dataset.b === pack)
    return Number(input.value) > 0 && !(Number(select?.value) > 0)
  })
  const hint = overLimit ? 'Dispatch bags exceed the pending quantity.'
    : missingPack ? 'Select a pack size to calculate the total quantity.'
    : kind === 'dispatch' ? 'Quantities update as you enter dispatch bags.'
    : 'Quantities update as you enter bags and pack sizes.'
  const quantity = kind === 'order'
    ? form.querySelector('[data-c="ot"]')?.textContent?.trim()
    : String([...form.querySelectorAll('[data-c="dq"]')]
        .reduce((sum, item) => sum + (Number((item.textContent || '').replace(/,/g, '')) || 0), 0))
  return {
    products,
    quantity: quantity || '0',
    reference: value(kind === 'order' ? '[data-b="od.party"]' : '[data-b="dp.billNo"]') || '—',
    hint,
    warning: overLimit || missingPack,
  }
}

export function FormOverview({ kind }: { kind: FormKind }) {
  const [summary, setSummary] = useState<Summary>({ products: 0, quantity: '0', reference: '—', hint: '', warning: false })
  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setSummary(readSummary(kind)))
    }
    update()
    const main = document.getElementById('main')
    main?.addEventListener('input', update)
    main?.addEventListener('change', update)
    return () => {
      cancelAnimationFrame(frame)
      main?.removeEventListener('input', update)
      main?.removeEventListener('change', update)
    }
  }, [kind])

  const jump = (index: number) => {
    const section = document.querySelectorAll<HTMLElement>('#main .form > .sec')[index]
    const heading = section?.querySelector<HTMLElement>('h2')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    section?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
  }
  return <section className={`form-overview form-overview--${kind}`} aria-label="Form overview">
    <div className="form-overview__intro">
      <div className="form-overview__symbol" aria-hidden="true">
        {kind === 'order' ? <ClipboardList size={25} /> : <Truck size={25} />}
      </div>
      <div>
        <p className="form-overview__eyebrow">MAYUR • ORDER DESK</p>
        <h2>{kind === 'order' ? 'Order workspace' : 'Dispatch workspace'}</h2>
        <p className="form-overview__description">
          {kind === 'order' ? 'Enter party details and build your product list.' : 'Review items, invoice and transport details.'}
        </p>
      </div>
    </div>
    <div className="form-overview__stats" aria-live="polite">
      <div><span>Products</span><strong>{summary.products}</strong></div>
      <div><span>Total quantity</span><strong>{summary.quantity}</strong></div>
      <div><span>{kind === 'order' ? 'Party' : 'Invoice no.'}</span><strong title={summary.reference}>{summary.reference}</strong></div>
    </div>
    {summary.hint && <p className={`form-overview__hint${summary.warning ? ' form-overview__hint--warning' : ''}`} role="status">
      {summary.hint}
    </p>}
    <nav className="form-overview__steps" aria-label="Jump to form section">
      {sections[kind].map(({ label, icon: Icon }, index) =>
        <button key={label} type="button" onClick={() => jump(index)}>
          <span>{index + 1}</span><Icon size={15} aria-hidden="true" />{label}
        </button>,
      )}
    </nav>
  </section>
}

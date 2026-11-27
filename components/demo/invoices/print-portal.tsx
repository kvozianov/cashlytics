'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// Printing hides every direct child of <body> except this one, so the app
// chrome and dialogs never reach the paper. The sheet already sets its own
// ink-on-white colours; the page behind it is reset to white as well.
const PRINT_CSS = `
.invoice-print-root { display: none; }
@media print {
  @page { margin: 14mm 12mm; }
  html, body { background: #fff !important; height: auto !important; overflow: visible !important; }
  body > *:not(.invoice-print-root) { display: none !important; }
  .invoice-print-root {
    display: block !important;
    --background: #fff; --card: #fff; --card-foreground: #0b0b0d; --foreground: #0b0b0d;
    --muted-foreground: #5e5e64; --border: rgb(11 11 13 / 0.2); --border-strong: #0b0b0d;
    color: #0b0b0d; background: #fff;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .invoice-print-root .invoice-paper { border: 0 !important; border-radius: 0 !important; max-width: 100%; }
  .invoice-print-root .invoice-paper > div { padding: 0 !important; }
}
`

const subscribe = () => () => {}

/** Renders `children` straight into <body>, visible only when printing. */
export function PrintPortal({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  return (
    <>
      <style href="cashlytics-invoice-print" precedence="default">
        {PRINT_CSS}
      </style>
      {mounted && createPortal(<div className="invoice-print-root">{children}</div>, document.body)}
    </>
  )
}

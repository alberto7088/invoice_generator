import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value, currency = 'USD') {
  const code = /^[A-Z]{3}$/.test(String(currency)) ? String(currency) : 'USD'
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)
  } catch {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)
  }
}

/** Plain number for mixed-currency rollups (no conversion). */
export function formatPlainAmount(value) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)
}

export function formatDate(value) {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

/** Display label from ledger `sequence_number` (assigned on confirm). */
export function formatInvoiceNumberFromSequence(sequenceNumber) {
  const n = Number(sequenceNumber)
  if (!Number.isFinite(n) || n < 1) return '—'
  return `INV-${String(Math.floor(n)).padStart(6, '0')}`
}

/** List / UI label: drafts are not numbered until confirmed. */
export function displayInvoiceNumber(inv) {
  if (!inv) return '—'
  const st = String(inv.status ?? '').toLowerCase()
  if (st === 'draft' || inv.sequence_number == null || inv.sequence_number === '') {
    return 'Draft'
  }
  return formatInvoiceNumberFromSequence(inv.sequence_number)
}

export function invoiceNumberFormatter(raw) {
  if (raw === null || raw === undefined || raw === '') return '—'
  const n = Number.parseInt(String(raw), 10)
  if (!Number.isNaN(n)) {
    return `INV-${String(n).padStart(6, '0')}`
  }
  return String(raw)
}

/** Line subtotal: prefers stored `total` (generated) over qty × price. */
export function computeInvoiceTotal(invoice) {
  const items = invoice?.invoice_items ?? []
  const subtotal = items.reduce((sum, item) => {
    const lineTotal =
      item.total != null && item.total !== ''
        ? Number(item.total)
        : Number(item.quantity ?? 0) * Number(item.unit_price ?? 0)
    return sum + lineTotal
  }, 0)
  const taxPct = Number(invoice?.tax_rate ?? 0)
  return subtotal * (1 + taxPct / 100)
}

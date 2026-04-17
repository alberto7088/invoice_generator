import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { InvoicePdfDownloadButton } from '@/components/invoices/InvoicePdfDownloadButton'
import { useInvoices } from '@/hooks/useInvoices'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { normalizeInvoiceCurrency } from '@/lib/currencies'
import {
  computeInvoiceTotal,
  displayInvoiceNumber,
  formatCurrency,
  formatDate,
} from '@/lib/utils'

export default function InvoicesList() {
  const { fetchInvoicesWithItems, deleteInvoicesByIds } = useInvoices()
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(() => new Set())
  const [deleting, setDeleting] = useState(false)
  const selectAllRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchInvoicesWithItems()
      setRows(data)
      setSelected(new Set())
    } catch (e) {
      setError(e.message ?? 'Failed to load invoices')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [fetchInvoicesWithItems])

  useEffect(() => {
    load()
  }, [load])

  const sorted = [...rows].sort((a, b) => {
    const ta = new Date(a.issue_date || a.created_at).getTime()
    const tb = new Date(b.issue_date || b.created_at).getTime()
    return tb - ta
  })

  const sortedIds = sorted.map((r) => r.id)
  const allSelected =
    sorted.length > 0 &&
    selected.size === sorted.length &&
    sorted.every((r) => selected.has(r.id))
  const someSelected = selected.size > 0 && !allSelected

  useEffect(() => {
    const el = selectAllRef.current
    if (el) el.indeterminate = someSelected
  }, [someSelected])

  function toggleAll() {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(sortedIds))
  }

  function toggleOne(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function removeInvoices(ids) {
    const list = [...ids]
    if (!list.length) return
    const label =
      list.length === 1
        ? 'Delete this invoice? Line items will be removed. This cannot be undone.'
        : `Delete ${list.length} invoices? Line items will be removed. This cannot be undone.`
    if (!window.confirm(label)) return
    setDeleting(true)
    setError('')
    try {
      await deleteInvoicesByIds(list)
      await load()
    } catch (e) {
      setError(e.message ?? 'Could not delete invoice(s)')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Invoices
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create and manage invoices for your clients.
          </p>
        </div>
        <Button asChild className="shrink-0 gap-2 self-start sm:self-auto">
          <Link to="/invoices/new">
            <Plus className="size-4" />
            New invoice
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-sm text-zinc-700">
            <span className="font-medium">{selected.size}</span> invoice
            {selected.size === 1 ? '' : 's'} selected
          </p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleting}
            onClick={() => removeInvoices(selected)}
          >
            {deleting ? 'Deleting…' : 'Delete selected'}
          </Button>
        </div>
      ) : null}

      <section className="rounded-lg border border-zinc-100 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pr-0">
                <span className="sr-only">Select</span>
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                  checked={allSelected}
                  onChange={toggleAll}
                  disabled={loading || sorted.length === 0}
                  aria-label="Select all invoices"
                />
              </TableHead>
              <TableHead>Invoice #</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Issue date</TableHead>
              <TableHead className="text-center">Cur.</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12 text-center">
                <span className="sr-only">Download PDF</span>
              </TableHead>
              <TableHead className="w-12 text-right">
                <span className="sr-only">Delete</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={10}
                  className="h-24 text-center text-sm text-zinc-500"
                >
                  Loading…
                </TableCell>
              </TableRow>
            ) : sorted.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={10}
                  className="h-24 text-center text-sm text-zinc-500"
                >
                  No invoices yet.{' '}
                  <Link
                    to="/invoices/new"
                    className="font-medium text-zinc-800 underline"
                  >
                    Create your first invoice
                  </Link>
                  .
                </TableCell>
              </TableRow>
            ) : (
              sorted.map((inv) => {
                const amount = computeInvoiceTotal(inv)
                const ccy = normalizeInvoiceCurrency(inv.currency)
                return (
                  <TableRow
                    key={inv.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/invoices/${inv.id}`)}
                  >
                    <TableCell
                      className="w-10 pr-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                        checked={selected.has(inv.id)}
                        onChange={() => toggleOne(inv.id)}
                        aria-label={`Select invoice ${displayInvoiceNumber(inv)}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {displayInvoiceNumber(inv)}
                    </TableCell>
                    <TableCell>{inv.clients?.name ?? '—'}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-zinc-600">
                      {inv.title ?? '—'}
                    </TableCell>
                    <TableCell className="text-zinc-600">
                      {formatDate(inv.issue_date)}
                    </TableCell>
                    <TableCell className="text-center text-sm text-zinc-600">
                      {ccy}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(amount, ccy)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} />
                    </TableCell>
                    <TableCell
                      className="text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <InvoicePdfDownloadButton
                        invoiceId={inv.id}
                        size="icon"
                        variant="ghost"
                        disabled={deleting}
                      />
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-zinc-400 hover:text-red-600"
                        disabled={deleting}
                        aria-label="Delete invoice"
                        onClick={() => removeInvoices([inv.id])}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}

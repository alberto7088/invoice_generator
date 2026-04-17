import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useInvoices } from '@/hooks/useInvoices'
import { StatCard } from '@/components/ui/StatCard'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

// ---------------------------------------------------------------------------
// EUR → GBP conversion
// ---------------------------------------------------------------------------
// TODO: replace with a real historical-rate fetch, e.g.:
//   GET https://api.frankfurter.app/{YYYY-MM-DD}?from=EUR&to=GBP
//   returns { rates: { GBP: 0.8412 } }
// The date to pass is the invoice's updated_at (the day it was marked paid).
async function fetchEurGbpRate(/* dateStr */) {
  return 0.86 // placeholder
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0)
}

function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999)
}

function inRange(dateStr, start, end) {
  if (!dateStr) return false
  const t = new Date(dateStr).getTime()
  return t >= start.getTime() && t <= end.getTime()
}

export default function Dashboard() {
  const { session } = useAuth()
  const { fetchInvoicesWithItems } = useInvoices()
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [eurRates, setEurRates] = useState({}) // { [invoiceId]: number }

  const load = useCallback(async () => {
    if (!session) return
    setLoading(true)
    setLoadError('')
    try {
      const data = await fetchInvoicesWithItems()
      setRows(data)
    } catch (e) {
      setLoadError(e.message ?? 'Failed to load invoices')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [fetchInvoicesWithItems, session])

  useEffect(() => {
    load()
  }, [load])

  const { stats, statsByCurrency, recentInvoices, mixedCurrency, statCurrency, paidEurInvoices } =
    useMemo(() => {
      const now = new Date()
      const monthStart = startOfMonth(now)
      const monthEnd = endOfMonth(now)

      let totalInvoiced = 0
      let outstanding = 0
      let paidThisMonth = 0
      let draftCount = 0
      const statsByCurrency = {}

      for (const inv of rows) {
        const st = String(inv.status ?? '').toLowerCase()
        if (st === 'draft') {
          draftCount += 1
          continue
        }
        const ccy = normalizeInvoiceCurrency(inv.currency)
        const amount = computeInvoiceTotal(inv)

        if (!statsByCurrency[ccy]) {
          statsByCurrency[ccy] = { totalInvoiced: 0, outstanding: 0, paidThisMonth: 0 }
        }

        totalInvoiced += amount
        statsByCurrency[ccy].totalInvoiced += amount

        if (st === 'confirmed') {
          outstanding += amount
          statsByCurrency[ccy].outstanding += amount
        }
        if (st === 'paid') {
          const paidRef = inv.paid_at ?? inv.updated_at
          if (inRange(paidRef, monthStart, monthEnd)) {
            paidThisMonth += amount
            statsByCurrency[ccy].paidThisMonth += amount
          }
        }
      }

      const sorted = [...rows].sort((a, b) => {
        const ta = new Date(a.issue_date || a.created_at).getTime()
        const tb = new Date(b.issue_date || b.created_at).getTime()
        return tb - ta
      })

      const ledgerRows = rows.filter(
        (r) => String(r.status ?? '').toLowerCase() !== 'draft'
      )
      const currencyCodes = [
        ...new Set(ledgerRows.map((r) => normalizeInvoiceCurrency(r.currency))),
      ]
      const mixedCurrency = currencyCodes.length > 1
      const statCurrency = currencyCodes.length === 1 ? currencyCodes[0] : 'USD'

      const paidEurInvoices = rows
        .filter(
          (inv) =>
            String(inv.status ?? '').toLowerCase() === 'paid' &&
            normalizeInvoiceCurrency(inv.currency) === 'EUR'
        )
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())

      return {
        stats: { totalInvoiced, outstanding, paidThisMonth, draftCount },
        statsByCurrency,
        recentInvoices: sorted.slice(0, 10),
        mixedCurrency,
        statCurrency,
        paidEurInvoices,
      }
    }, [rows])

  // Fetch EUR → GBP rate for each paid EUR invoice by its payment date
  useEffect(() => {
    if (!paidEurInvoices.length) return
    for (const inv of paidEurInvoices) {
      if (eurRates[inv.id] !== undefined) continue
      const dateStr = inv.updated_at?.slice(0, 10) ?? ''
      fetchEurGbpRate(dateStr).then((rate) =>
        setEurRates((prev) => ({ ...prev, [inv.id]: rate }))
      )
    }
  }, [paidEurInvoices]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Overview of invoices and cash position.
          </p>
        </div>
        <Button asChild className="shrink-0 gap-2 self-start sm:self-auto">
          <Link to="/invoices/new">
            <Plus className="size-4" />
            New Invoice
          </Link>
        </Button>
      </div>

      {loadError ? (
        <p className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </p>
      ) : null}

      {/* ── Stats ── */}
      {mixedCurrency && !loading ? (
        // Multi-currency: one card per currency + drafts
        <div className="space-y-3">
          {Object.entries(statsByCurrency).map(([ccy, s]) => (
            <Card key={ccy} className="border-zinc-100 shadow-sm">
              <CardHeader className="px-6 pb-2 pt-4">
                <CardTitle className="text-sm font-semibold text-zinc-700">
                  {ccy}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-4 px-6 pb-4">
                <div>
                  <p className="text-xs text-zinc-500">Total invoiced</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900">
                    {formatCurrency(s.totalInvoiced, ccy)}
                  </p>
                  <p className="text-xs text-zinc-400">Confirmed + paid</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Outstanding</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900">
                    {formatCurrency(s.outstanding, ccy)}
                  </p>
                  <p className="text-xs text-zinc-400">Awaiting payment</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Paid this month</p>
                  <p className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900">
                    {formatCurrency(s.paidThisMonth, ccy)}
                  </p>
                  <p className="text-xs text-zinc-400">By updated_at</p>
                </div>
              </CardContent>
            </Card>
          ))}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Drafts"
              value={String(stats.draftCount)}
              delta="Not on the ledger until confirmed"
            />
          </div>
        </div>
      ) : (
        // Single currency: original 4-card layout
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total invoiced (all time)"
            value={loading ? '…' : formatCurrency(stats.totalInvoiced, statCurrency)}
            delta="Confirmed + paid only (drafts excluded)"
          />
          <StatCard
            label="Outstanding"
            value={loading ? '…' : formatCurrency(stats.outstanding, statCurrency)}
            delta="Confirmed, awaiting payment"
          />
          <StatCard
            label="Paid this month"
            value={loading ? '…' : formatCurrency(stats.paidThisMonth, statCurrency)}
            delta="Uses updated_at when status is paid"
          />
          <StatCard
            label="Drafts"
            value={loading ? '…' : String(stats.draftCount)}
            delta="Not on the ledger until confirmed"
          />
        </div>
      )}

      {/* ── EUR → GBP conversion ── */}
      {!loading && paidEurInvoices.length > 0 ? (
        <section className="rounded-lg border border-zinc-100 bg-white shadow-sm">
          <div className="border-b border-zinc-100 px-6 py-4">
            <h2 className="text-lg font-semibold text-zinc-900">
              EUR invoices — GBP equivalent
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Rate fetched for the date each invoice was marked paid.{' '}
              <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                placeholder — 0.86
              </span>
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Invoice #</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Date paid</TableHead>
                <TableHead className="text-right">EUR amount</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead className="text-right">GBP equivalent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paidEurInvoices.map((inv) => {
                const eurAmount = computeInvoiceTotal(inv)
                const rate = eurRates[inv.id]
                const gbpAmount = rate != null ? eurAmount * rate : null
                return (
                  <TableRow
                    key={inv.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/invoices/${inv.id}`)}
                  >
                    <TableCell className="font-medium">
                      {displayInvoiceNumber(inv)}
                    </TableCell>
                    <TableCell>{inv.clients?.name ?? '—'}</TableCell>
                    <TableCell className="text-zinc-600">
                      {formatDate(inv.paid_at ?? inv.updated_at)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(eurAmount, 'EUR')}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-zinc-500">
                      {rate != null ? rate.toFixed(4) : '…'}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {gbpAmount != null ? formatCurrency(gbpAmount, 'GBP') : '…'}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </section>
      ) : null}

      {/* ── Recent invoices ── */}
      <section className="rounded-lg border border-zinc-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-900">
            Recent invoices
          </h2>
          <Link
            to="/invoices"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            View all
          </Link>
        </div>
        <div className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Invoice #</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Issue date</TableHead>
                <TableHead className="text-center">Cur.</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-sm text-zinc-500"
                  >
                    Loading…
                  </TableCell>
                </TableRow>
              ) : recentInvoices.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-sm text-zinc-500"
                  >
                    No invoices yet. Create one to see it here.
                  </TableCell>
                </TableRow>
              ) : (
                recentInvoices.map((inv) => {
                  const clientName = inv.clients?.name ?? '—'
                  const period =
                    inv.period && String(inv.period).trim() !== ''
                      ? String(inv.period).trim()
                      : '—'
                  const amount = computeInvoiceTotal(inv)
                  const ccy = normalizeInvoiceCurrency(inv.currency)
                  return (
                    <TableRow
                      key={inv.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                    >
                      <TableCell className="font-medium">
                        {displayInvoiceNumber(inv)}
                      </TableCell>
                      <TableCell>{clientName}</TableCell>
                      <TableCell className="text-zinc-600">{period}</TableCell>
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
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  )
}

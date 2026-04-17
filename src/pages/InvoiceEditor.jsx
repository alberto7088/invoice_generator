import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useClients } from '@/hooks/useClients'
import { useInvoices } from '@/hooks/useInvoices'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { LineItemsEditor } from '@/components/invoices/LineItemsEditor'
import { InvoicePdfDownloadButton } from '@/components/invoices/InvoicePdfDownloadButton'
import {
  emptyRow,
  lineItemsFromInvoice,
  parseLineItemsForSave,
} from '@/lib/invoiceLineItems'
import {
  INVOICE_CURRENCIES,
  normalizeInvoiceCurrency,
} from '@/lib/currencies'
import { displayInvoiceNumber, formatInvoiceNumberFromSequence } from '@/lib/utils'

const todayStr = () => new Date().toISOString().slice(0, 10)

const selectClass =
  'flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2'

export default function InvoiceEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const { fetchClients } = useClients()
  const {
    fetchInvoiceById,
    createInvoiceWithItems,
    updateInvoiceWithItems,
    deleteInvoicesByIds,
    confirmInvoice,
  } = useInvoices()

  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  const [clientId, setClientId] = useState('')
  const [ledgerLabel, setLedgerLabel] = useState('Draft')
  const [ledgerSeq, setLedgerSeq] = useState(null)
  const [title, setTitle] = useState('')
  const [period, setPeriod] = useState('')
  const [issueDate, setIssueDate] = useState(todayStr)
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('draft')
  const [paidAt, setPaidAt] = useState('')
  const [notes, setNotes] = useState('')
  const [taxRate, setTaxRate] = useState('0')
  const [currency, setCurrency] = useState('USD')
  const [lines, setLines] = useState([emptyRow()])

  const loadClients = useCallback(async () => {
    try {
      const list = await fetchClients()
      setClients(list)
    } catch {
      setClients([])
    }
  }, [fetchClients])

  const loadInvoice = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError('')
    setNotFound(false)
    try {
      const data = await fetchInvoiceById(id)
      if (!data) {
        setNotFound(true)
        return
      }
      setClientId(data.client_id ?? '')
      setLedgerSeq(
        data.sequence_number != null && data.sequence_number !== ''
          ? Number(data.sequence_number)
          : null
      )
      setLedgerLabel(displayInvoiceNumber(data))
      setTitle(data.title ?? '')
      setPeriod(data.period ?? '')
      setIssueDate(data.issue_date?.slice(0, 10) ?? todayStr())
      setDueDate(data.due_date?.slice(0, 10) ?? '')
      setStatus(data.status ?? 'draft')
      setPaidAt(data.paid_at?.slice(0, 10) ?? '')
      setNotes(data.notes ?? '')
      setTaxRate(String(data.tax_rate ?? 0))
      setCurrency(normalizeInvoiceCurrency(data.currency))
      setLines(lineItemsFromInvoice(data.invoice_items))
    } catch (e) {
      setError(e.message ?? 'Failed to load invoice')
    } finally {
      setLoading(false)
    }
  }, [fetchInvoiceById, id])

  useEffect(() => {
    loadClients()
  }, [loadClients])

  useEffect(() => {
    if (isNew) {
      setLoading(false)
      return
    }
    loadInvoice()
  }, [isNew, loadInvoice])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const parsedLines = parseLineItemsForSave(lines)
    if (parsedLines.length === 0) {
      setError('Add at least one line item with a description.')
      return
    }
    if (!issueDate) {
      setError('Issue date is required.')
      return
    }

    const invoicePayload = {
      client_id: clientId || null,
      title: title.trim() || null,
      period: period.trim() || null,
      issue_date: issueDate,
      due_date: dueDate || null,
      notes: notes.trim() || null,
      tax_rate: Number(taxRate) || 0,
      currency: normalizeInvoiceCurrency(currency),
    }

    if (status === 'draft') {
      invoicePayload.status = 'draft'
    } else if (status === 'confirmed') {
      invoicePayload.status = 'confirmed'
    } else if (status === 'paid') {
      invoicePayload.status = 'paid'
      invoicePayload.paid_at = paidAt || null
    } else {
      invoicePayload.status = 'draft'
    }

    setSaving(true)
    try {
      if (isNew) {
        const { id: newId } = await createInvoiceWithItems(
          invoicePayload,
          parsedLines
        )
        navigate(`/invoices/${newId}`, { replace: true })
      } else {
        await updateInvoiceWithItems(id, invoicePayload, parsedLines)
        await loadInvoice()
      }
    } catch (err) {
      setError(err.message ?? 'Could not save invoice')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmInvoice() {
    if (!id || status !== 'draft') return
    setError('')
    const parsedLines = parseLineItemsForSave(lines)
    if (parsedLines.length === 0) {
      setError('Add at least one line item before confirming.')
      return
    }
    setConfirming(true)
    try {
      const invoicePayload = {
        client_id: clientId || null,
        title: title.trim() || null,
        period: period.trim() || null,
        issue_date: issueDate,
        due_date: dueDate || null,
        status: 'draft',
        notes: notes.trim() || null,
        tax_rate: Number(taxRate) || 0,
        currency: normalizeInvoiceCurrency(currency),
      }
      await updateInvoiceWithItems(id, invoicePayload, parsedLines)
      await confirmInvoice(id)
      await loadInvoice()
    } catch (err) {
      setError(err.message ?? 'Could not confirm invoice')
    } finally {
      setConfirming(false)
    }
  }

  async function handleDeleteInvoice() {
    if (!id || isNew) return
    if (
      !window.confirm(
        `Delete ${ledgerLabel}? This cannot be undone.`
      )
    ) {
      return
    }
    setDeleting(true)
    setError('')
    try {
      await deleteInvoicesByIds([id])
      navigate('/invoices', { replace: true })
    } catch (err) {
      setError(err.message ?? 'Could not delete invoice')
    } finally {
      setDeleting(false)
    }
  }

  if (notFound) {
    return (
      <div className="rounded-lg border border-zinc-100 bg-white p-10 text-center shadow-sm">
        <p className="text-zinc-600">Invoice not found.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/invoices">Back to invoices</Link>
        </Button>
      </div>
    )
  }

  const ledgerDisplay =
    status === 'draft'
      ? 'Draft (no ledger number yet)'
      : ledgerSeq != null && Number.isFinite(ledgerSeq)
        ? formatInvoiceNumberFromSequence(ledgerSeq)
        : ledgerLabel

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="ghost" size="sm" asChild className="gap-1 px-0">
          <Link to="/invoices">
            <ArrowLeft className="size-4" />
            All invoices
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          {isNew ? 'New invoice' : 'Edit invoice'}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isNew
            ? 'Saves as a draft. Confirm when ready to receive the next INV number.'
            : 'Drafts stay off the sequence until you confirm.'}
        </p>
      </div>

      {error ? (
        <p className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-zinc-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Invoice details</CardTitle>
              <CardDescription>
                {isNew
                  ? 'New invoices are drafts until you confirm them from the editor.'
                  : 'Ledger numbers are assigned only when you confirm a draft.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {!isNew ? (
                <div className="space-y-2 sm:col-span-2">
                  <Label>Ledger number</Label>
                  <p className="rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-900">
                    {ledgerDisplay}
                  </p>
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600 sm:col-span-2">
                  Saves as <strong>draft</strong>. Confirm later to get the next
                  sequential INV number.
                </div>
              )}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="client_id">Client</Label>
                <select
                  id="client_id"
                  className={selectClass}
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                >
                  <option value="">No client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {clients.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No clients yet.{' '}
                    <Link to="/clients" className="underline">
                      Add a client first
                    </Link>
                    .
                  </p>
                ) : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="status">Status</Label>
                {status === 'draft' ? (
                  <p className="rounded-md border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                    Draft — use <strong>Confirm invoice</strong> below to add
                    this to the ledger.
                  </p>
                ) : status === 'confirmed' ? (
                  <select
                    id="status"
                    className={selectClass}
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value)
                      if (e.target.value === 'paid' && !paidAt) {
                        setPaidAt(todayStr())
                      }
                    }}
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="paid">Paid</option>
                  </select>
                ) : (
                  <p className="rounded-md border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                    Paid
                  </p>
                )}
                {status === 'paid' ? (
                  <div className="space-y-2 mt-3">
                    <Label htmlFor="paid_at">Date paid</Label>
                    <Input
                      id="paid_at"
                      type="date"
                      value={paidAt}
                      onChange={(e) => setPaidAt(e.target.value)}
                    />
                  </div>
                ) : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Consulting — April"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="period">Period</Label>
                <Input
                  id="period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="e.g. April 2026 or free text"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="issue_date">Issue date</Label>
                <Input
                  id="issue_date"
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due_date">Due date</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tax_rate">Tax rate (%)</Label>
                <Input
                  id="tax_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <select
                  id="currency"
                  className={selectClass}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {INVOICE_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Optional notes shown on the invoice…"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-zinc-100 shadow-sm">
            <CardContent className="pt-6">
              <LineItemsEditor lines={lines} onChange={setLines} />
            </CardContent>
          </Card>

          {!isNew && status === 'draft' ? (
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-4 py-4">
              <p className="text-sm text-blue-950">
                Confirming assigns the next sequential <strong>INV-</strong> number
                based on existing confirmed and paid invoices, then locks this
                document into the ledger.
              </p>
              <Button
                type="button"
                className="mt-3"
                disabled={saving || confirming || deleting}
                onClick={handleConfirmInvoice}
              >
                {confirming ? 'Confirming…' : 'Confirm invoice'}
              </Button>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving || confirming || deleting}>
                {saving ? 'Saving…' : isNew ? 'Save draft' : 'Save changes'}
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link to="/invoices">Cancel</Link>
              </Button>
              {!isNew ? (
                <InvoicePdfDownloadButton
                  invoiceId={id}
                  showLabel
                  variant="outline"
                  disabled={loading || saving || confirming || deleting}
                />
              ) : null}
            </div>
            {!isNew ? (
              <Button
                type="button"
                variant="destructive"
                disabled={saving || confirming || deleting}
                onClick={handleDeleteInvoice}
              >
                {deleting ? 'Deleting…' : 'Delete invoice'}
              </Button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  )
}

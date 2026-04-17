import { useCallback } from 'react'
import { supabase } from '@/lib/supabase'

const LS_RATE_TYPE = 'invoice_tracker_invoice_items_rate_type'
const SS_REPROBE = 'invoice_tracker_rate_type_reprobed'

function includeRateTypeInApi() {
  try {
    return localStorage.getItem(LS_RATE_TYPE) !== 'false'
  } catch {
    return true
  }
}

function setRateTypeColumnUnavailable() {
  try {
    localStorage.setItem(LS_RATE_TYPE, 'false')
  } catch {
    /* ignore */
  }
}

function setRateTypeColumnAvailable() {
  try {
    localStorage.removeItem(LS_RATE_TYPE)
  } catch {
    /* ignore */
  }
}

function isMissingRateTypeError(err) {
  const m = String(err?.message ?? err ?? '').toLowerCase()
  return m.includes('rate_type')
}

function invoiceItemsSelect(includeRateType) {
  const base =
    'id, quantity, unit_price, total, description, sort_order'
  return includeRateType ? `${base}, rate_type` : base
}

function buildInvoiceSelect(includeRateType) {
  return `
  id,
  client_id,
  invoice_number,
  sequence_number,
  title,
  period,
  issue_date,
  due_date,
  status,
  notes,
  tax_rate,
  currency,
  paid_at,
  created_at,
  updated_at,
  clients ( id, name, address, vat_number, company_number ),
  invoice_items ( ${invoiceItemsSelect(includeRateType)} )
`
}

function mapItemsForInsert(invoiceId, items, includeRateType) {
  return items.map((row, i) => {
    const base = {
      invoice_id: invoiceId,
      description: row.description,
      quantity: Number(row.quantity) || 0,
      unit_price: Number(row.unit_price) || 0,
      sort_order: i,
    }
    if (includeRateType) {
      base.rate_type = row.rate_type === 'daily' ? 'daily' : 'hourly'
    }
    return base
  })
}

async function insertInvoiceItems(invoiceId, items) {
  let useRt = includeRateTypeInApi()
  const attempt = async (rt) => {
    const payload = mapItemsForInsert(invoiceId, items, rt)
    return supabase.from('invoice_items').insert(payload)
  }
  let { error } = await attempt(useRt)
  if (error && useRt && isMissingRateTypeError(error)) {
    setRateTypeColumnUnavailable()
    ;({ error } = await attempt(false))
  }
  if (error) throw error
}

function invoiceSelectOrders(query) {
  return query
    .order('issue_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .order('sort_order', { ascending: true, foreignTable: 'invoice_items' })
}

/** Never let the browser overwrite ledger numbering. */
function stripLedgerFields(row) {
  if (!row || typeof row !== 'object') return row
  const { invoice_number: _in, sequence_number: _sn, ...rest } = row
  return rest
}

export function useInvoices() {
  const fetchInvoicesWithItems = useCallback(async () => {
    let useRt = includeRateTypeInApi()
    try {
      if (
        !useRt &&
        typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(SS_REPROBE) !== '1'
      ) {
        sessionStorage.setItem(SS_REPROBE, '1')
        const probe = await invoiceSelectOrders(
          supabase.from('invoices').select(buildInvoiceSelect(true))
        )
        if (!probe.error) {
          setRateTypeColumnAvailable()
          useRt = true
          return probe.data ?? []
        }
      }
    } catch {
      /* ignore probe */
    }

    const run = (rt) =>
      invoiceSelectOrders(
        supabase.from('invoices').select(buildInvoiceSelect(rt))
      )

    let { data, error } = await run(useRt)
    if (error && useRt && isMissingRateTypeError(error)) {
      setRateTypeColumnUnavailable()
      ;({ data, error } = await run(false))
    }
    if (error) throw error
    if (useRt && !error) setRateTypeColumnAvailable()
    return data ?? []
  }, [])

  const fetchInvoices = useCallback(async () => {
    const { data, error } = await supabase
      .from('invoices')
      .select(
        `
        id,
        invoice_number,
        sequence_number,
        currency,
        status,
        issue_date,
        client_id,
        clients ( name )
      `
      )
      .order('issue_date', { ascending: false })

    if (error) throw error
    return data ?? []
  }, [])

  const fetchInvoiceById = useCallback(async (id) => {
    let useRt = includeRateTypeInApi()
    const run = (rt) =>
      supabase.from('invoices').select(buildInvoiceSelect(rt)).eq('id', id).maybeSingle()

    let { data, error } = await run(useRt)
    if (error && useRt && isMissingRateTypeError(error)) {
      setRateTypeColumnUnavailable()
      ;({ data, error } = await run(false))
    }
    if (error) throw error
    if (useRt && !error) setRateTypeColumnAvailable()
    return data
  }, [])

  const createInvoice = useCallback(async (payload) => {
    const { data, error } = await supabase
      .from('invoices')
      .insert(payload)
      .select('id')
      .single()

    if (error) throw error
    return data
  }, [])

  const updateInvoice = useCallback(async (id, patch) => {
    const { data, error } = await supabase
      .from('invoices')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) throw error
    return data
  }, [])

  const confirmInvoice = useCallback(async (invoiceId) => {
    const { data, error } = await supabase.rpc('confirm_invoice', {
      p_inv_id: invoiceId,
    })
    if (error) throw error
    return data
  }, [])

  const createInvoiceWithItems = useCallback(async (invoiceRow, items) => {
    const {
      invoice_number: _on,
      sequence_number: _sn,
      status: _st,
      ...rest
    } = invoiceRow
    const draftNumber = `DRAFT-${crypto.randomUUID()}`

    const { data: inv, error } = await supabase
      .from('invoices')
      .insert({
        ...stripLedgerFields(rest),
        status: 'draft',
        invoice_number: draftNumber,
        sequence_number: null,
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (error) throw error

    if (items?.length) {
      try {
        await insertInvoiceItems(inv.id, items)
      } catch (itemErr) {
        await supabase.from('invoices').delete().eq('id', inv.id)
        throw itemErr
      }
    }

    return { id: inv.id }
  }, [])

  const deleteInvoicesByIds = useCallback(async (ids) => {
    const list = [...new Set(ids)].filter(Boolean)
    if (!list.length) return
    const { error } = await supabase.from('invoices').delete().in('id', list)
    if (error) throw error
  }, [])

  const updateInvoiceWithItems = useCallback(async (id, invoiceRow, items) => {
    const safe = stripLedgerFields(invoiceRow)
    const { error: upErr } = await supabase
      .from('invoices')
      .update({
        ...safe,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (upErr) throw upErr

    const { error: delErr } = await supabase
      .from('invoice_items')
      .delete()
      .eq('invoice_id', id)

    if (delErr) throw delErr

    if (items?.length) {
      await insertInvoiceItems(id, items)
    }

    return { id }
  }, [])

  return {
    fetchInvoicesWithItems,
    fetchInvoices,
    fetchInvoiceById,
    createInvoice,
    updateInvoice,
    createInvoiceWithItems,
    updateInvoiceWithItems,
    deleteInvoicesByIds,
    confirmInvoice,
  }
}

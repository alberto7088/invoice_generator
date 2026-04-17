import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import {
  computeInvoiceTotal,
  formatCurrency,
  formatInvoiceNumberFromSequence,
} from '@/lib/utils'

const MUTED = '#525252'
const BORDER = '#d4d4d4'
const HEADER_BG = '#f4f4f5'

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    padding: 44,
    color: '#171717',
    lineHeight: 1.35,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerLeft: { width: '52%' },
  headerRight: { width: '42%' },
  title: {
    fontFamily: 'Times-Roman',
    fontSize: 22,
    letterSpacing: 1,
    alignSelf: 'flex-end',
    height: 28,
  },
  periodBanner: {
    fontSize: 10,
    letterSpacing: 0.5,
    color: MUTED,
    alignSelf: 'flex-end',
    marginBottom: 14,
  },
  companyLine: { marginBottom: 2 },
  clientDetailLine: { marginBottom: 2, fontSize: 9 },
  metaLabel: { color: MUTED, fontSize: 8, textAlign: 'right' },
  metaValue: { fontSize: 10, fontFamily: 'Helvetica-Bold', textAlign: 'right', marginBottom: 6 },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    marginBottom: 6,
    marginTop: 4,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: HEADER_BG,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  colDesc: { width: '44%' },
  colQty: { width: '18%', textAlign: 'right' },
  colUnit: { width: '20%', textAlign: 'right' },
  colTot: { width: '18%', textAlign: 'right' },
  th: { fontFamily: 'Helvetica-Bold', fontSize: 7 },
  totalRow: {
    flexDirection: 'row',
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  footerTitle: {
    fontFamily: 'Helvetica-Bold',
    marginTop: 20,
    marginBottom: 6,
  },
  footerLine: { marginBottom: 3 },
  terms: {
    marginTop: 12,
    fontSize: 8,
    fontStyle: 'italic',
    color: MUTED,
  },
})

function invoiceMonthBanner(issueDate) {
  if (!issueDate) return ''
  const d = new Date(issueDate)
  if (Number.isNaN(d.getTime())) return ''
  return d
    .toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    .toUpperCase()
}

function formatIssueDate(issueDate) {
  if (!issueDate) return '-'
  const d = new Date(issueDate)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function invoiceNumberForPdf(inv) {
  const st = String(inv?.status ?? '').toLowerCase()
  if (st === 'draft') return 'Draft (provisional)'
  if (inv?.sequence_number != null && inv.sequence_number !== '') {
    return formatInvoiceNumberFromSequence(inv.sequence_number)
  }
  return String(inv?.invoice_number ?? '-')
}

function qtyCell(item) {
  const qty = Number(item.quantity) || 0
  const rt = item.rate_type === 'daily' ? 'daily' : 'hourly'
  const unit = rt === 'daily' ? 'days' : 'hours'
  return `${qty} ${unit}`
}

function unitPriceCell(item, currency) {
  const rt = item.rate_type === 'daily' ? 'daily' : 'hourly'
  const per = rt === 'daily' ? 'day' : 'hour'
  const p = formatCurrency(Number(item.unit_price) || 0, currency)
  return `${p} per ${per}`
}

function lineAmount(item) {
  const t =
    item.total != null && item.total !== ''
      ? Number(item.total)
      : Number(item.quantity ?? 0) * Number(item.unit_price ?? 0)
  return t
}

/** Pick the bank account matching the invoice currency, fall back to GBP, then first. */
function pickBankAccount(bankAccounts, currency) {
  if (!bankAccounts?.length) return null
  return (
    bankAccounts.find((a) => a.currency === currency) ??
    bankAccounts.find((a) => a.currency === 'GBP') ??
    bankAccounts[0]
  )
}

export function InvoicePdfDocument({ invoice, company, bankAccounts }) {
  const ccy = invoice?.currency || 'USD'
  const items = [...(invoice?.invoice_items ?? [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )
  const subtotal = items.reduce((s, it) => s + lineAmount(it), 0)
  const taxPct = Number(invoice?.tax_rate ?? 0)
  const taxAmount = subtotal * (taxPct / 100)
  const grandTotal = computeInvoiceTotal(invoice)
  const client = invoice?.clients
  const invNo = invoiceNumberForPdf(invoice)
  const periodForMeta =
    invoice?.period && String(invoice.period).trim()
      ? String(invoice.period).trim()
      : '-'

  const co = company ?? {}
  const bankAccount = pickBankAccount(bankAccounts, ccy)

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* ── Header: company left, INVOICE title + meta right ── */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            {co.name ? (
              <Text style={[styles.companyLine, { fontFamily: 'Helvetica-Bold' }]}>
                {co.name}
              </Text>
            ) : (
              <Text style={[styles.companyLine, { color: MUTED }]}>
                Your company name (Settings)
              </Text>
            )}
            {co.address
              ? String(co.address)
                  .split(/\r?\n/)
                  .map((line, i) =>
                    line.trim() ? (
                      <Text key={i} style={styles.companyLine}>
                        {line.trim()}
                      </Text>
                    ) : null
                  )
              : null}
            {co.vat_number ? (
              <Text style={styles.companyLine}>VAT / TIN: {co.vat_number}</Text>
            ) : null}
            {co.contact_line ? (
              <Text style={styles.companyLine}>{co.contact_line}</Text>
            ) : null}
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.title}>INVOICE</Text>
            <Text style={styles.periodBanner}>
              {invoiceMonthBanner(invoice?.issue_date) || ' '}
            </Text>
            <Text style={styles.metaLabel}>Invoice number</Text>
            <Text style={styles.metaValue}>{invNo}</Text>
            <Text style={styles.metaLabel}>Date of issue</Text>
            <Text style={styles.metaValue}>{formatIssueDate(invoice?.issue_date)}</Text>
            <Text style={styles.metaLabel}>Invoice for period</Text>
            <Text style={styles.metaValue}>{periodForMeta}</Text>
          </View>
        </View>

        {/* ── Client details ── */}
        <Text style={styles.sectionTitle}>Client details</Text>
        <View style={{ marginBottom: 16 }}>
          {client?.name ? (
            <Text style={{ fontFamily: 'Helvetica-Bold', marginBottom: 4 }}>
              {client.name}
            </Text>
          ) : (
            <Text style={{ color: MUTED }}>No client on file</Text>
          )}
          {client?.name && client?.address?.trim()
            ? String(client.address)
                .split(/\r?\n/)
                .map((line, i) => {
                  const t = line.trim()
                  if (!t) return null
                  return (
                    <Text key={i} style={styles.clientDetailLine}>
                      {t}
                    </Text>
                  )
                })
            : null}
          {client?.company_number?.trim() ? (
            <Text style={styles.clientDetailLine}>
              Company number: {client.company_number.trim()}
            </Text>
          ) : null}
          {client?.vat_number?.trim() ? (
            <Text style={styles.clientDetailLine}>
              VAT number: {client.vat_number.trim()}
            </Text>
          ) : null}
        </View>

        {/* ── Line items table ── */}
        <View style={styles.tableHeader}>
          <Text style={[styles.th, styles.colDesc]}>DESCRIPTION OF SERVICES</Text>
          <Text style={[styles.th, styles.colQty]}>QTY</Text>
          <Text style={[styles.th, styles.colUnit]}>UNIT PRICE</Text>
          <Text style={[styles.th, styles.colTot]}>TOTAL</Text>
        </View>
        {items.map((item, idx) => (
          <View
            key={item.id ?? `line-${idx}`}
            style={styles.tableRow}
            wrap={false}
          >
            <Text style={styles.colDesc}>{item.description ?? '-'}</Text>
            <Text style={styles.colQty}>{qtyCell(item)}</Text>
            <Text style={styles.colUnit}>{unitPriceCell(item, ccy)}</Text>
            <Text style={styles.colTot}>
              {formatCurrency(lineAmount(item), ccy)}
            </Text>
          </View>
        ))}

        <View style={styles.totalRow}>
          <Text style={{ width: '82%', fontFamily: 'Helvetica-Bold' }}>TOTAL</Text>
          <Text style={{ width: '18%', textAlign: 'right', fontFamily: 'Helvetica-Bold' }}>
            {formatCurrency(grandTotal, ccy)} ({ccy})
          </Text>
        </View>

        {taxPct > 0 ? (
          <View style={{ marginTop: 4, paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 8, color: MUTED }}>
              Subtotal {formatCurrency(subtotal, ccy)} · Tax ({taxPct}%){' '}
              {formatCurrency(taxAmount, ccy)}
            </Text>
          </View>
        ) : null}

        {/* ── Payable to ── */}
        <Text style={styles.footerTitle}>Payable to</Text>
        {co.name ? <Text style={styles.footerLine}>{co.name}</Text> : null}
        {bankAccount ? (
          <>
            {bankAccount.bank_name ? (
              <Text style={styles.footerLine}>Bank: {bankAccount.bank_name}</Text>
            ) : null}
            {bankAccount.bank_address ? (
              <Text style={styles.footerLine}>{bankAccount.bank_address}</Text>
            ) : null}
            {bankAccount.sort_code ? (
              <Text style={styles.footerLine}>Sort code: {bankAccount.sort_code}</Text>
            ) : null}
            {bankAccount.account_number ? (
              <Text style={styles.footerLine}>Account number: {bankAccount.account_number}</Text>
            ) : null}
            {bankAccount.bank_iban ? (
              <Text style={styles.footerLine}>IBAN: {bankAccount.bank_iban}</Text>
            ) : null}
            {bankAccount.bank_swift ? (
              <Text style={styles.footerLine}>SWIFT: {bankAccount.bank_swift}</Text>
            ) : null}
            {bankAccount.bic ? (
              <Text style={styles.footerLine}>BIC: {bankAccount.bic}</Text>
            ) : null}
          </>
        ) : (
          <Text style={[styles.footerLine, { color: MUTED }]}>
            Add bank details in Settings &gt; Company.
          </Text>
        )}

        <Text style={styles.terms}>
          {invoice?.due_date
            ? `Payment due by ${formatIssueDate(invoice.due_date)}.`
            : 'Payment due within 30 days of invoice date.'}
        </Text>
      </Page>
    </Document>
  )
}

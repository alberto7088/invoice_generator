import { pdf } from '@react-pdf/renderer'
import { InvoicePdfDocument } from '@/pdf/InvoicePdfDocument'
import { formatInvoiceNumberFromSequence } from '@/lib/utils'

function filenameForInvoice(invoice) {
  const st = String(invoice?.status ?? '').toLowerCase()
  if (
    st !== 'draft' &&
    invoice?.sequence_number != null &&
    invoice.sequence_number !== ''
  ) {
    return formatInvoiceNumberFromSequence(invoice.sequence_number).replace(
      /[^a-zA-Z0-9-_]+/g,
      '_'
    )
  }
  const raw = String(invoice?.invoice_number ?? 'invoice').slice(0, 60)
  return raw.replace(/[^a-zA-Z0-9-_]+/g, '_')
}

export async function downloadInvoicePdf(invoice, company, bankAccounts) {
  const blob = await pdf(
    <InvoicePdfDocument invoice={invoice} company={company} bankAccounts={bankAccounts} />
  ).toBlob()
  const name = filenameForInvoice(invoice)
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = `${name}.pdf`
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}

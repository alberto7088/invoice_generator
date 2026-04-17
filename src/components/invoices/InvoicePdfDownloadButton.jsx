import { useState } from 'react'
import { Download } from 'lucide-react'
import { useInvoices } from '@/hooks/useInvoices'
import { useCompanySettings } from '@/hooks/useCompanySettings'
import { useBankAccounts } from '@/hooks/useBankAccounts'
import { Button } from '@/components/ui/button'
import { downloadInvoicePdf } from '@/pdf/downloadInvoicePdf'
import { cn } from '@/lib/utils'

export function InvoicePdfDownloadButton({
  invoiceId,
  disabled = false,
  className,
  variant = 'outline',
  size = 'default',
  showLabel = false,
}) {
  const { fetchInvoiceById } = useInvoices()
  const { fetchCompanySettings } = useCompanySettings()
  const { fetchBankAccounts } = useBankAccounts()
  const [loading, setLoading] = useState(false)

  async function handleClick(e) {
    e?.stopPropagation?.()
    if (!invoiceId || loading || disabled) return
    setLoading(true)
    try {
      const [invoice, company, bankAccounts] = await Promise.all([
        fetchInvoiceById(invoiceId),
        fetchCompanySettings(),
        fetchBankAccounts(),
      ])
      if (!invoice) return
      await downloadInvoicePdf(invoice, company, bankAccounts)
    } catch (err) {
      console.error(err)
      window.alert(err?.message ?? 'Could not generate PDF')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn(showLabel ? 'gap-2' : '', className)}
      disabled={disabled || loading || !invoiceId}
      onClick={handleClick}
      aria-label={showLabel ? undefined : 'Download PDF'}
      title="Download PDF"
    >
      <Download className="size-4" />
      {showLabel ? (loading ? 'Preparing…' : 'PDF') : null}
    </Button>
  )
}

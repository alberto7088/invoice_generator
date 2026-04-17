/** ISO 4217 codes supported in the invoice currency picker. */
export const INVOICE_CURRENCIES = [
  { code: 'USD', label: 'USD — US dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — Pound sterling' },
  { code: 'CHF', label: 'CHF — Swiss franc' },
  { code: 'CAD', label: 'CAD — Canadian dollar' },
  { code: 'AUD', label: 'AUD — Australian dollar' },
  { code: 'JPY', label: 'JPY — Japanese yen' },
  { code: 'SEK', label: 'SEK — Swedish krona' },
  { code: 'NOK', label: 'NOK — Norwegian krone' },
  { code: 'DKK', label: 'DKK — Danish krone' },
  { code: 'PLN', label: 'PLN — Polish złoty' },
  { code: 'CZK', label: 'CZK — Czech koruna' },
]

const VALID_CODES = new Set(INVOICE_CURRENCIES.map((c) => c.code))

export function normalizeInvoiceCurrency(code) {
  const c = String(code ?? 'USD')
    .trim()
    .toUpperCase()
    .slice(0, 3)
  return VALID_CODES.has(c) ? c : 'USD'
}

export function emptyRow() {
  return {
    localKey: crypto.randomUUID(),
    rate_type: 'hourly',
    description: '',
    quantity: '1',
    unit_price: '0',
  }
}

export function lineItemsFromInvoice(invoiceItems) {
  const list = invoiceItems?.length
    ? [...invoiceItems].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      )
    : []
  if (list.length === 0) {
    return [emptyRow()]
  }
  return list.map((item) => ({
    localKey: item.id ?? crypto.randomUUID(),
    rate_type:
      item.rate_type === 'daily' || item.rate_type === 'hourly'
        ? item.rate_type
        : 'hourly',
    description: item.description ?? '',
    quantity: String(item.quantity ?? 1),
    unit_price: String(item.unit_price ?? 0),
  }))
}

export function parseLineItemsForSave(lines) {
  return lines
    .map((row) => ({
      rate_type: row.rate_type === 'daily' ? 'daily' : 'hourly',
      description: row.description?.trim() ?? '',
      quantity: Number(row.quantity) || 0,
      unit_price: Number(row.unit_price) || 0,
    }))
    .filter((row) => row.description !== '')
}

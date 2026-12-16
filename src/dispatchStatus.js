export const DEFAULT_DISPATCH_STATUS = 'all'

export const DISPATCH_STATUS_LABELS = {
  'to-dispatch': 'To dispatch',
  pending: 'Pending',
  partial: 'Partially dispatched',
  dispatched: 'Dispatched',
  all: 'All statuses',
}

export function invoiceDispatchStatus(invoice) {
  if (!invoice.items.length) return 'pending'
  const hasBalance = invoice.items.some((item) => item.dispatched < item.boxes)
  if (!hasBalance) return 'dispatched'
  return invoice.items.some((item) => item.dispatched > 0) ? 'partial' : 'pending'
}

export function matchesInvoiceFilters(invoice, filters) {
  return Object.entries(filters).every(([field, value]) => {
    if (field === 'dispatchStatus') {
      const status = invoiceDispatchStatus(invoice)
      if (value === 'to-dispatch') return status !== 'dispatched'
      return !value || value === 'all' || status === value
    }
    return !value || invoice[field] === value
  })
}

export function hasActiveInvoiceFilters(filters) {
  return Object.entries(filters).some(([field, value]) =>
    field === 'dispatchStatus' ? !!value && value !== DEFAULT_DISPATCH_STATUS : !!value,
  )
}

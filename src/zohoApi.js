// Loads invoices from Zoho Creator and shapes them like the objects the UI already uses.
// Read only: nothing is written back to Creator.

const REPORTS = {
  invoices: 'All_Invoices',
  items: 'All_Invoice_Items',
  customers: 'All_Customers',
  dispatchItems: 'All_Dispatch_Items',
}

// Field link names. A field must be present in the report, or Creator silently leaves it out.
const FIELDS = {
  invoices: 'Invoice_No,Invoice_Date,Customer,Status,Payment_Terms,Transport,Delivery_Location1,Subtotal,Total_Special_Discount_Amount,GST_Amount,Grand_Total,Advance_Paid,Amount_Paid,Amount_Received',
  items: 'Invoice,Product,Rate_Source,Packing_variant,Size,Brand,Flavour,Total_No_Box,Weight_per_Box_Kg,Rate_per_Kg',
  customers: 'Customer_ID,Name',
  dispatchItems: 'Invoice_No,No_of_CTNs_Dispatched',
}

const NOT_SET = 'Not set'
const NO_RECORDS = [3100, 9220, 9280]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/* the SDK rejects with either an object or an object wrapping a JSON string */
function errorBody(error) {
  try {
    const text = error?.responseText
    return text ? JSON.parse(text) : error
  } catch {
    return error
  }
}

const withTimeout = (promise, report) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`No response from Zoho Creator for ${report}`)), 30000)
  promise.then(resolve, reject).finally(() => clearTimeout(timer))
})

async function fetchAll(name) {
  const report = REPORTS[name]
  const records = []
  let cursor
  do {
    let response
    try {
      response = await withTimeout(window.ZOHO.CREATOR.DATA.getRecords({
        report_name: report, field_config: 'custom', fields: FIELDS[name], max_records: 1000,
        ...(cursor ? { record_cursor: cursor } : {}),
      }), report)
    } catch (error) {
      const body = errorBody(error)
      if (NO_RECORDS.includes(body?.code)) break
      throw new Error(`${report}: ${body?.message || body?.description || 'request failed'}`)
    }
    if (NO_RECORDS.includes(response.code)) break
    if (response.code !== 3000) throw new Error(`${report}: ${response.message || `error ${response.code}`}`)
    records.push(...response.data)
    cursor = response.record_cursor
  } while (cursor)
  return records
}

const num = (value) => Number(String(value ?? '').replace(/,/g, '')) || 0
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
// lookup values arrive as { ID, zc_display_value }
const label = (lookup) => clean(typeof lookup === 'string' ? lookup : lookup?.zc_display_value || lookup?.display_value)

// "10-Dec-2026" -> "10-12-2026"
function shortDate(value) {
  const [d, m, y] = String(value || '').split('-')
  const month = MONTHS.indexOf(m) + 1
  return month ? `${d}-${String(month).padStart(2, '0')}-${y}` : value || ''
}
const sortKey = (date) => date.split('-').reverse().join('')

function paymentCode(record) {
  if (record.Payment_Terms === 'Credit') return 'C'
  if (record.Payment_Terms === 'Paid' || record.Status === 'Paid') return 'P'
  return ''
}

export async function loadInvoices() {
  // one at a time: Creator caps simultaneous and per-minute calls
  const invoiceRecords = await fetchAll('invoices')
  const itemRecords = await fetchAll('items')
  const customerRecords = await fetchAll('customers')
  const dispatchRecords = await fetchAll('dispatchItems')

  const customerById = new Map(customerRecords.map((c) => [c.ID, c]))

  const itemsByInvoice = new Map()
  itemRecords.forEach((record) => {
    const invoiceId = record.Invoice?.ID
    if (!invoiceId) return
    itemsByInvoice.set(invoiceId, [...(itemsByInvoice.get(invoiceId) || []), record])
  })

  const sentByInvoice = new Map()
  dispatchRecords.forEach((record) => {
    const invoiceId = record.Invoice_No?.ID
    if (!invoiceId) return
    sentByInvoice.set(invoiceId, (sentByInvoice.get(invoiceId) || 0) + num(record.No_of_CTNs_Dispatched))
  })

  const customerNames = {}
  const invoices = invoiceRecords
    .filter((record) => record.Status !== 'Cancelled' && itemsByInvoice.has(record.ID))
    .map((record) => {
      const customer = customerById.get(record.Customer?.ID)
      const customerId = clean(customer?.Customer_ID) || record.Customer?.ID || NOT_SET
      customerNames[customerId] = label(record.Customer) || label(customer?.Name) || customerId

      // Dispatch rows point to an invoice, not to a product line: fill the lines in order.
      let sent = sentByInvoice.get(record.ID) || 0
      const items = itemsByInvoice.get(record.ID)
        .sort((a, b) => a.ID.localeCompare(b.ID))
        .map((item) => {
          const boxes = num(item.Total_No_Box)
          const dispatched = Math.min(boxes, sent)
          sent -= dispatched
          return {
            id: item.ID,
            product: label(item.Product) || 'Product not set',
            source: clean(item.Rate_Source),
            variant: label(item.Packing_variant),
            size: label(item.Size),
            brand: label(item.Brand),
            flavour: label(item.Flavour),
            boxes,
            wpb: num(item.Weight_per_Box_Kg),
            rate: num(item.Rate_per_Kg),
            dispatched,
          }
        })

      return {
        id: record.Invoice_No || record.ID,
        recordId: record.ID,
        date: shortDate(record.Invoice_Date),
        customer: customerId,
        customerName: customerNames[customerId],
        status: record.Status || NOT_SET,
        paid: paymentCode(record),
        paymentTerms: record.Payment_Terms || NOT_SET,
        transport: label(record.Transport).replace(/^-\s*/, '') || NOT_SET,
        delivery: label(record.Delivery_Location1) || NOT_SET,
        subtotal: num(record.Subtotal),
        discount: num(record.Total_Special_Discount_Amount),
        gst: num(record.GST_Amount),
        grand: num(record.Grand_Total),
        received: num(record.Amount_Received) || num(record.Advance_Paid) + num(record.Amount_Paid),
        // the Invoice form has no fields for these yet, so their filters stay empty
        packLoc: '', shift: '', transaction: '', unit: '', pickupLocation: '',
        items,
      }
    })
    .sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.id.localeCompare(a.id, undefined, { numeric: true }))

  return { invoices, customerNames }
}

// `npm run dev` in a plain browser tab has no Creator to talk to, so it keeps the sample data.
export const useSampleData = import.meta.env.DEV && window.self === window.top

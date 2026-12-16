// Static demo data – replace with Zoho Creator API calls later.
export const SHIFTS = ['First Shift', 'Second Shift', 'Third Shift', 'Door Step Pickup']
export const VEHICLE_CAPACITY_KG = 8000

// Sample names for the static demo customer IDs.
export const CUSTOMER_NAMES = {
  'Customer ID - 001': 'Sunrise Traders',
  'Customer ID - 002': 'Lakshmi Stores',
  'Customer ID - 003': 'Sree Foods',
  'Customer ID - 004': 'Anand Enterprises',
  'Customer ID - 0017': 'Royal Distributors',
  'Customer ID - 006': 'Metro Supermarket',
  'Customer ID - 035': 'Grand Mart',
}

// Demo delivery destinations; replace with customer delivery locations from the API.
const DELIVERY_LOCATIONS = {
  '001': 'CHENNAI',
  '002': 'GUWAHATI',
  '003': 'COIMBATORE',
  '004': 'MADURAI',
  '006': 'SALEM',
  '0017': 'BENGALURU',
  '035': 'HYDERABAD',
  '012': 'KOCHI',
  '013': 'MYSURU',
  '014': 'TRICHY',
}
const deliveryName = (value) => DELIVERY_LOCATIONS[value.replace('Delivery Location - ', '')] || value

// Sample invoice filter fields. Replace with actual invoice metadata from the API.
const DEMO_FILTER_FIELDS = {
  'INV-2401': { shift: 'First Shift', transaction: 'TXN-2401', unit: 'Unit 1', pickupLocation: 'Main warehouse' },
  'INV-2402': { shift: 'First Shift', transaction: 'TXN-2402', unit: 'Unit 1', pickupLocation: 'Main warehouse' },
  'INV-2408': { shift: 'Second Shift', transaction: 'TXN-2408', unit: 'Unit 2', pickupLocation: 'North warehouse' },
  'INV-2409': { shift: 'Third Shift', transaction: 'TXN-2409', unit: 'Unit 1', pickupLocation: 'South warehouse' },
  'INV-2403': { shift: 'Second Shift', transaction: 'TXN-2403', unit: 'Unit 2', pickupLocation: 'North warehouse' },
  'INV-2404': { shift: 'First Shift', transaction: 'TXN-2404', unit: 'Unit 1', pickupLocation: 'Main warehouse' },
  'INV-2405': { shift: 'Third Shift', transaction: 'TXN-2405', unit: 'Unit 2', pickupLocation: 'South warehouse' },
  'INV-2406': { shift: 'Second Shift', transaction: 'TXN-2406', unit: 'Unit 1', pickupLocation: 'North warehouse' },
  'INV-2407': { shift: 'First Shift', transaction: 'TXN-2407', unit: 'Unit 2', pickupLocation: 'Main warehouse' },
}

// item: product, source, variant (packing variant), size, brand, flavour,
//       boxes (billed), wpb (weight per box, kg), rate (₹/kg), dispatched (boxes already sent)
const it = (product, variant, size, brand, flavour, boxes, wpb, rate, dispatched = 0, source = 'Customer Price') => ({
  product, source, variant, size, brand, flavour, boxes, wpb, rate, dispatched,
})

const inv = (id, date, customer, packLoc, paid, paymentTerms, transport, delivery, discount, items) => {
  const subtotal = items.reduce((s, i) => s + i.boxes * i.wpb * i.rate, 0)
  const grand = subtotal - discount
  return {
    id, date, customer, packLoc, paid, paymentTerms, transport, delivery: deliveryName(delivery), discount,
    status: 'Confirmed', subtotal, gst: 0, grand,
    received: paid === 'P' ? grand : 0,
    items: items.map((x, n) => ({ ...x, id: `i${n + 1}` })),
  }
}

export const INVOICES = [
  inv('INV-2401', '09-12-2026', 'Customer ID - 001', 'S', 'P', 'Advance', 'Transport ID - 001', 'Delivery Location - 001', 0, [
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 5, 20, 127),
  ]),
  inv('INV-2402', '09-12-2026', 'Customer ID - 002', 'A', 'P', 'Advance', 'Transport ID - 002', 'Delivery Location - 002', 500, [
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 12, 20, 127),
    it('4.5 - Appalam Papad - 50 pcs', 'BOX PACKING', '4.5"', 'MAHARAJA', 'Pepper', 8, 20, 134),
  ]),
  // Additional demo invoices to illustrate multiple delivery locations.
  inv('INV-2408', '09-12-2026', 'Customer ID - 002', 'S', 'P', 'Advance', 'Transport ID - 002', 'SILCHAR', 0, [
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 6, 20, 127),
  ]),
  inv('INV-2409', '09-12-2026', 'Customer ID - 002', 'V', 'P', 'Advance', 'Transport ID - 002', 'DIBRUGARH', 0, [
    it('4.5 - Appalam Papad - 50 pcs', 'BOX PACKING', '4.5"', 'MAHARAJA', 'Pepper', 4, 20, 134),
  ]),
  inv('INV-2403', '09-12-2026', 'Customer ID - 003', 'A', 'C', 'Credit - 15 days', 'Transport ID - 003', 'Delivery Location - 003', 0, [
    it('5.5 - Appalam Papad - 40 pcs', 'KATTU PACKING', '5.5"', 'SRI MAHA', 'Plain', 7, 36, 131),
    it('3.5 - Appalam Papad - 60 pcs', 'POUCH PACKING', '3.5"', 'SRI MAHA', 'Garlic', 4, 18, 138, 2),
    it('4.5 - Appalam Papad - 50 pcs', 'BOX PACKING', '4.5"', 'SRI MAHA', 'Jeera', 6, 14, 136),
  ]),
  inv('INV-2404', '09-12-2026', 'Customer ID - 004', 'A', 'P', 'Advance', 'Transport ID - 001', 'Delivery Location - 004', 0, [
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 2, 40, 127),
  ]),
  inv('INV-2405', '08-12-2026', 'Customer ID - 0017', 'V', 'C', 'Credit - 30 days', 'Transport ID - 004', 'Delivery Location - 0017', 0, [
    it('4.5 - Appalam Papad - 50 pcs', 'BOX PACKING', '4.5"', 'MAHARAJA', 'Pepper', 20, 30, 134),
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 10, 20, 127),
  ]),
  inv('INV-2406', '08-12-2026', 'Customer ID - 006', 'S', 'P', 'Advance', 'Transport ID - 002', 'Delivery Location - 006', 250, [
    it('3.5 - Appalam Papad - 60 pcs', 'POUCH PACKING', '3.5"', 'MAHARAJA', 'Garlic', 15, 18, 138),
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 3, 20, 127),
  ]),
  inv('INV-2407', '08-12-2026', 'Customer ID - 035', 'A/S', 'P', 'Advance', 'Transport ID - 035', 'Delivery Location - 035', 1500, [
    it('3.5 - Appalam Papad - 60 pcs', 'KATTU PACKING', '3.5"', 'MAHARAJA', 'Plain', 100, 15, 127),
  ]),
].map((invoice) => ({ ...invoice, ...DEMO_FILTER_FIELDS[invoice.id] }))

// Dispatches already created – shown in the Shipment tab where LR numbers are added.
// Demo pick-up warehouse of the older dispatches; the API will return it with each invoice.
const SEED_PICKUP = {
  'INV-2301': 'Main warehouse', 'INV-2302': 'Main warehouse', 'INV-2303': 'North warehouse', 'INV-2304': 'South warehouse',
  'INV-2310': 'North warehouse', 'INV-2311': 'South warehouse', 'INV-2312': 'Main warehouse',
}
const dRow = (dsp, invId, customer, packLoc, ctns, weight, gross, tr, lr = '', shipped = false, shippedOn = '') => ({
  id: `${dsp}:${invId}`, invId, pickupLocation: SEED_PICKUP[invId] || 'Main warehouse', customer, packLoc, ctns, weight, gross, transport: `Transport ID - ${tr}`, delivery: deliveryName(`Delivery Location - ${tr}`), lr, shipped, shippedOn,
})
export const SEED_DISPATCHES = [
  {
    no: 'DSP-19', date: '08-12-2026', shift: 'Second Shift', preparedBy: 'Dispatch Supervisor', status: 'Dispatched',
    rows: [
      dRow('DSP-19', 'INV-2310', 'Customer ID - 0012', 'S', 5, 100, 104, '012'),
      dRow('DSP-19', 'INV-2311', 'Customer ID - 0013', 'S', 20, 336, 345, '013'),
      dRow('DSP-19', 'INV-2312', 'Customer ID - 0014', 'A', 1, 40, 41, '014', '6613136', true, '08-12-2026'),
    ],
  },
  {
    no: 'DSP-18', date: '07-12-2026', shift: 'Third Shift', preparedBy: 'Admin', status: 'Dispatched',
    rows: [
      dRow('DSP-18', 'INV-2301', 'Customer ID - 001', 'S', 5, 100, 103, '001'),
      dRow('DSP-18', 'INV-2302', 'Customer ID - 002', 'A', 20, 400, 410, '002'),
      dRow('DSP-18', 'INV-2303', 'Customer ID - 003', 'A', 7, 252, 258, '003'),
      dRow('DSP-18', 'INV-2304', 'Customer ID - 004', 'A', 2, 80, 82, '004'),
    ],
  },
]

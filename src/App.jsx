import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Boxes, Check, ChevronDown, FileText, ListFilter, MapPin, RotateCcw, Search, Truck, Users, X } from 'lucide-react'
import Backdrop from './Backdrop.jsx'
import DispatchWidget from './DispatchWidget.jsx'
import SearchableFilter from './SearchableFilter.jsx'
import { CUSTOMER_NAMES, INVOICES, SEED_DISPATCHES, SHIFTS } from './data.js'
import { loadInvoices, useSampleData } from './zohoApi.js'
import { DEFAULT_DISPATCH_STATUS, DISPATCH_STATUS_LABELS, hasActiveInvoiceFilters, invoiceDispatchStatus, matchesInvoiceFilters } from './dispatchStatus.js'
import './App.css'

const EMPTY_FILTERS = { shift: '', customer: '', transaction: '', unit: '', pickupLocation: '', dispatchStatus: DEFAULT_DISPATCH_STATUS }

function CustomerTable({ invoices, customerNames, filters, onFilterChange, onResetFilters, onSelect }) {
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const selectAllRef = useRef(null)
  const hasFilters = hasActiveInvoiceFilters(filters)
  const filterOptions = useMemo(() => Object.fromEntries(
    ['shift', 'transaction', 'unit', 'pickupLocation'].map((field) => [
      field, field === 'shift'
        ? [...new Set([...SHIFTS, ...invoices.map((invoice) => invoice[field]).filter(Boolean)])]
        : [...new Set(invoices.map((invoice) => invoice[field]).filter(Boolean))].sort(),
    ]),
  ), [invoices])
  const customerOptions = useMemo(() => [...new Set(invoices.map((invoice) => invoice.customer))].map((id) => ({
    id, name: customerNames[id] || id,
  })).sort((a, b) => a.name.localeCompare(b.name)), [invoices, customerNames])
  const matchingInvoices = useMemo(() => invoices.filter((invoice) => matchesInvoiceFilters(invoice, filters)), [invoices, filters])
  const customers = useMemo(() => {
    const groups = new Map()
    matchingInvoices.forEach((invoice) => {
      const entry = groups.get(invoice.customer) || {
        id: invoice.customer, name: customerNames[invoice.customer] || invoice.customer,
        locations: new Set(), statuses: new Set(), invoiceCount: 0, pending: 0, cartons: 0,
      }
      const remaining = invoice.items.reduce((sum, item) => sum + Math.max(0, item.boxes - item.dispatched), 0)
      entry.locations.add(invoice.delivery)
      entry.statuses.add(invoiceDispatchStatus(invoice))
      entry.invoiceCount += 1
      entry.pending += remaining > 0 ? 1 : 0
      entry.cartons += remaining
      groups.set(invoice.customer, entry)
    })
    return [...groups.values()].map((entry) => ({
      ...entry,
      locations: [...entry.locations].sort(),
      status: entry.statuses.size === 1 ? [...entry.statuses][0] : 'partial',
    }))
  }, [matchingInvoices, customerNames])
  const search = query.trim().toLowerCase()
  const shown = customers.filter((item) => [item.id, item.name, ...item.locations].some((field) => field.toLowerCase().includes(search)))
  const selectedCustomers = customers.filter((item) => selectedIds.includes(item.id))
  const selectedShown = shown.filter((item) => selectedIds.includes(item.id))
  const allShownSelected = shown.length > 0 && selectedShown.length === shown.length
  const pendingCount = customers.reduce((sum, item) => sum + item.pending, 0)
  const cartonCount = customers.reduce((sum, item) => sum + item.cartons, 0)

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = selectedShown.length > 0 && !allShownSelected
  }, [allShownSelected, selectedShown.length])

  const toggleCustomer = (id) => setSelectedIds((current) => (
    current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
  ))
  const toggleAllShown = () => setSelectedIds((current) => {
    const shownIds = new Set(shown.map((item) => item.id))
    return allShownSelected ? current.filter((id) => !shownIds.has(id)) : [...new Set([...current, ...shownIds])]
  })

  // shown above and below the table so the action is always close by
  const selectionBar = (position = 'top') => selectedCustomers.length > 0 && (
    <div className={`customer-selection-bar is-${position}`} role={position === 'top' ? 'status' : undefined}>
      <div className="customer-selection-bar__count"><i>{selectedCustomers.length}</i><b>{selectedCustomers.length === 1 ? 'customer' : 'customers'} selected</b></div>
      <div className="customer-selection-bar__actions">
        <button type="button" className="customer-selection-bar__clear" onClick={() => setSelectedIds([])}>Clear selection</button>
        <button type="button" className="customer-selection-bar__open" onClick={() => onSelect(selectedCustomers)}><FileText size={17} /> View selected invoices <em aria-hidden="true"><ArrowRight size={15} /></em></button>
      </div>
    </div>
  )

  return (
    <main className="customer-page">
      <header className="customer-page__hero">
        <div className="customer-page__intro">
          <div className="customer-page__icon"><Truck size={23} /></div>
          <div><p>DISPATCH WORKSPACE</p><h1>Customer invoices</h1><span>Select one or more customers to view their invoices and prepare a dispatch.</span></div>
        </div>
        <div className="customer-page__stats">
          <div><Users size={18} /><span><b>{customers.length}</b><small>{hasFilters ? 'Matching customers' : 'Customers'}</small></span></div>
          <div><FileText size={18} /><span><b>{pendingCount}</b><small>Pending invoices</small></span></div>
          <div><Boxes size={18} /><span><b>{cartonCount.toLocaleString('en-IN')}</b><small>Cartons pending</small></span></div>
        </div>
      </header>
      <section className="customer-directory" aria-labelledby="customer-directory-title">
        <div className="customer-directory__top">
          <div><h2 id="customer-directory-title">Customers</h2><p>Use the checkboxes to choose multiple customers, or open one customer directly.</p></div>
          <label className="customer-directory__search">
            <Search size={18} aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customer, ID or location" aria-label="Search customer, ID or location" />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={16} /></button>}
          </label>
        </div>
        <div className="customer-directory__filters invoice-filters">
          <div className="invoice-filters__heading">
            <div><ListFilter size={16} /><b>Filter invoices</b><span>Find customers with matching invoices</span></div>
            <button type="button" onClick={onResetFilters} disabled={!hasFilters}><RotateCcw size={14} /> Reset filters</button>
          </div>
          <div className="invoice-filters__grid">
            <SearchableFilter filterKey="shift" label="Shift" icon={ListFilter} value={filters.shift} onChange={(value) => onFilterChange('shift', value)} options={[{ id: '', name: 'All shifts' }, ...filterOptions.shift.map((value) => ({ id: value, name: value }))]} />
            <SearchableFilter filterKey="customer" label="Customer" icon={Users} value={filters.customer} onChange={(value) => onFilterChange('customer', value)} options={[{ id: '', name: 'All customers' }, ...customerOptions.map((option) => ({ ...option, detail: option.id }))]} />
            <SearchableFilter filterKey="transaction" label="Transaction" value={filters.transaction} onChange={(value) => onFilterChange('transaction', value)} options={[{ id: '', name: 'All transactions' }, ...filterOptions.transaction.map((value) => ({ id: value, name: value }))]} />
            <SearchableFilter filterKey="unit" label="Unit" icon={Boxes} value={filters.unit} onChange={(value) => onFilterChange('unit', value)} options={[{ id: '', name: 'All units' }, ...filterOptions.unit.map((value) => ({ id: value, name: value }))]} />
            <SearchableFilter filterKey="pickup-location" label="Pickup location" icon={MapPin} value={filters.pickupLocation} onChange={(value) => onFilterChange('pickupLocation', value)} options={[{ id: '', name: 'All pickup locations' }, ...filterOptions.pickupLocation.map((value) => ({ id: value, name: value }))]} />
            <SearchableFilter filterKey="dispatch-status" defaultValue={DEFAULT_DISPATCH_STATUS} label="Dispatch status" icon={Check} value={filters.dispatchStatus} onChange={(value) => onFilterChange('dispatchStatus', value)} options={['to-dispatch', 'pending', 'partial', 'dispatched', 'all'].map((value) => ({ id: value, name: DISPATCH_STATUS_LABELS[value] }))} />
          </div>
        </div>
        {selectionBar()}
        <div className="customer-directory__table-wrap">
          <table className="customer-table">
            <thead><tr><th scope="col" className="customer-table__select"><label className="customer-check"><input ref={selectAllRef} type="checkbox" aria-label="Select all visible customers" checked={allShownSelected} onChange={toggleAllShown} /></label></th><th scope="col">Customer</th><th scope="col">Customer ID</th><th scope="col">Delivery locations</th><th scope="col">Dispatch status</th><th scope="col">Cartons pending</th><th scope="col"><span className="sr-only">Open invoices</span></th></tr></thead>
            <tbody>
              {shown.map((item) => (
                <tr key={item.id} className={selectedIds.includes(item.id) ? 'is-selected' : ''} onClick={() => onSelect([item])}>
                  <td className="customer-table__select" onClick={(event) => event.stopPropagation()}><label className="customer-check"><input type="checkbox" aria-label={`Select ${item.name}`} checked={selectedIds.includes(item.id)} onChange={() => toggleCustomer(item.id)} /></label></td>
                  <td><button type="button" className="customer-table__person" onClick={(event) => { event.stopPropagation(); onSelect([item]) }}><span className="customer-table__avatar"><Users size={18} /></span><span><b>{item.name}</b><small>{item.invoiceCount} {hasFilters ? 'matching ' : ''}invoice{item.invoiceCount === 1 ? '' : 's'}</small></span></button></td>
                  <td className="customer-table__id">{item.id}</td>
                  <td><div className="customer-table__locations"><MapPin size={15} /><span>{item.locations.join(', ')}</span></div></td>
                  <td><span className={`customer-table__pending status-${item.status}`}>{DISPATCH_STATUS_LABELS[item.status]}</span></td>
                  <td className="customer-table__cartons">{item.cartons.toLocaleString('en-IN')} <small>ctns</small></td>
                  <td><button type="button" className="customer-table__open" aria-label={`View invoices for ${item.name}`} onClick={(event) => { event.stopPropagation(); onSelect([item]) }}>View invoices <em aria-hidden="true"><ArrowRight size={14} /></em></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && <div className="customer-directory__empty"><Search size={23} /><b>No customers found</b><span>Try a different search or filter combination.</span>{hasFilters && <button type="button" onClick={onResetFilters}>Reset filters</button>}</div>}
        </div>
        {selectionBar('bottom')}
        <div className="customer-directory__foot">Showing {shown.length} of {customers.length} {hasFilters ? 'matching ' : ''}customers</div>
      </section>
    </main>
  )
}

function DeliveryFilter({ available, selected, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const buttonRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const closeOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('focusin', closeOutside) }
  }, [open])
  const allSelected = available.length > 0 && selected.length === available.length
  const toggle = (location) => {
    if (selected.includes(location)) onChange(selected.filter((item) => item !== location))
    else onChange([...selected, location].sort())
  }
  return (
    <div className="delivery-filter" ref={ref} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); buttonRef.current?.focus() }
    }}>
      <button ref={buttonRef} type="button" className="delivery-filter__trigger" aria-expanded={open} aria-controls={open ? 'delivery-filter-options' : undefined} onClick={() => setOpen((current) => !current)}>
        <MapPin size={16} /><span>Delivery locations <b>{selected.length === available.length ? 'All' : selected.length || 'None'}</b></span><ChevronDown size={16} className={open ? 'up' : ''} />
      </button>
      {open && <div className="delivery-filter__menu" id="delivery-filter-options" role="group" aria-label="Delivery locations">
        <div className="delivery-filter__heading"><span>DELIVERY LOCATIONS</span><button type="button" onClick={() => onChange(allSelected ? [] : available)}>{allSelected ? 'Unselect all' : 'Select all'}</button></div>
        {available.map((item) => <label key={item} className="delivery-filter__option"><MapPin size={15} /><span>{item}</span><input type="checkbox" checked={selected.includes(item)} onChange={() => toggle(item)} /></label>)}
        <p>{selected.length ? `${selected.length} of ${available.length} selected` : 'No location selected – pick one to see invoices.'}</p>
      </div>}
    </div>
  )
}

export default function App() {
  const [variant, setVariant] = useState('dispatch')
  const [invoices, setInvoices] = useState(useSampleData ? INVOICES : [])
  const [customerNames, setCustomerNames] = useState(useSampleData ? CUSTOMER_NAMES : {})
  const [load, setLoad] = useState({ state: useSampleData ? 'ready' : 'loading', message: '' })
  const [attempt, setAttempt] = useState(0)
  const [customers, setCustomers] = useState([])
  const [locations, setLocations] = useState([])
  const [showCustomers, setShowCustomers] = useState(true)
  const [selectionVersion, setSelectionVersion] = useState(0)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const availableLocations = useMemo(() => [...new Set(invoices.filter((invoice) =>
    customers.includes(invoice.customer) && matchesInvoiceFilters(invoice, filters),
  ).map((invoice) => invoice.delivery))].sort(), [invoices, customers, filters])

  useEffect(() => {
    if (useSampleData) return
    let active = true
    loadInvoices().then((data) => {
      if (!active) return
      setInvoices(data.invoices)
      setCustomerNames(data.customerNames)
      setLoad({ state: 'ready', message: '' })
    }).catch((error) => {
      console.error(error)
      if (active) setLoad({ state: 'error', message: error.message })
    })
    return () => { active = false }
  }, [attempt])

  const selectCustomers = (items) => {
    const customerIds = items.map((item) => item.id)
    const selectedLocations = [...new Set(items.flatMap((item) => item.locations))].sort()
    setCustomers(customerIds)
    setLocations(selectedLocations)
    setSelectionVersion((current) => current + 1)
    setShowCustomers(false)
  }

  if (load.state !== 'ready') {
    return (
      <>
        <Backdrop variant="dispatch" />
        <main className="customer-page">
          <section className="customer-directory">
            <div className="customer-directory__empty" role={load.state === 'error' ? 'alert' : 'status'}>
              <FileText size={23} />
              <b>{load.state === 'error' ? 'Could not load invoices' : 'Loading invoices…'}</b>
              <span>{load.state === 'error' ? load.message : 'Fetching from Zoho Creator'}</span>
              {load.state === 'error' && <button type="button" onClick={() => { setLoad({ state: 'loading', message: '' }); setAttempt((n) => n + 1) }}>Try again</button>}
            </div>
          </section>
        </main>
      </>
    )
  }

  return (
    <>
      <Backdrop variant={showCustomers ? 'dispatch' : variant} />
      {showCustomers && <CustomerTable invoices={invoices} customerNames={customerNames} filters={filters} onFilterChange={(field, value) => setFilters((current) => ({ ...current, [field]: value }))} onResetFilters={() => setFilters(EMPTY_FILTERS)} onSelect={selectCustomers} />}
      {customers.length > 0 && <div hidden={showCustomers}>
        <DispatchWidget
          invoices={invoices}
          setInvoices={setInvoices}
          customers={customers}
          customerNames={customerNames}
          initialDispatches={useSampleData ? SEED_DISPATCHES : []}
          filters={filters}
          locations={locations}
          selectionVersion={selectionVersion}
          locationFilter={<DeliveryFilter available={availableLocations} selected={locations} onChange={(next) => {
            setLocations((current) => current.join('\u0000') === next.join('\u0000') ? current : next)
          }} />}
          onChangeCustomer={() => setShowCustomers(true)}
          onView={(view) => setVariant(view === 'shipment' ? 'ship' : view === 'check' ? 'check' : 'dispatch')}
        />
      </div>}
    </>
  )
}

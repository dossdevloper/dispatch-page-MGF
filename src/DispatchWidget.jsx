import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowLeft, ArrowRight, Search, Truck, PackageCheck, FileText, ChevronDown, Check, Minus, Plus,
  CalendarDays, MapPin, Boxes, X, CircleCheck, Wallet, AlertTriangle,
  RotateCcw, ShieldCheck, ListChecks, ListFilter, Send, IndianRupee, Tag, Trash2, Moon, Sun, Sunrise, Store, User, Scale, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import SearchableFilter from './SearchableFilter.jsx'
import { SHIFTS, VEHICLE_CAPACITY_KG } from './data.js'
import { DEFAULT_DISPATCH_STATUS, DISPATCH_STATUS_LABELS, hasActiveInvoiceFilters, matchesInvoiceFilters } from './dispatchStatus.js'
import './dispatch.css'

const PREPARED_BY = ['Admin', 'Dispatch Supervisor', 'Store Keeper', 'Accounts']

const balanceOf = (it) => it.boxes - it.dispatched
const itemStatus = (it) => (it.dispatched >= it.boxes ? ['Dispatched', 'ok'] : it.dispatched > 0 ? ['Partially Dispatched', 'part'] : ['Pending', 'wait'])
const key = (inv, it) => `${inv.id}:${it.id}`
const r1 = (n) => Math.round(n * 10) / 10
const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })
const fmt = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 1 })
const today = () => new Date().toISOString().slice(0, 10)
const signed = (n) => (n > 0 ? `+${n}` : String(n))

function AnimatedNumber({ value, decimals = 0 }) {
  const ref = useRef(null)
  const state = useRef({ v: 0 })
  useEffect(() => {
    const tween = gsap.to(state.current, {
      v: value, duration: 0.5, ease: 'power2.out',
      onUpdate: () => {
        if (ref.current) ref.current.textContent = state.current.v.toLocaleString('en-IN', {
          minimumFractionDigits: decimals, maximumFractionDigits: decimals,
        })
      },
    })
    return () => tween.kill()
  }, [value, decimals])
  return <span ref={ref}>0</span>
}

function PartyCell({ id, nameOf }) {
  const name = nameOf(id)
  return <span className="l">{name}{name !== id && <small>{id}</small>}</span>
}

function Stepper({ value, min = 0, max, onChange, label = 'quantity' }) {
  const [draft, setDraft] = useState(null)
  const update = (quantity) => onChange(Math.max(min, Math.min(max, quantity)))

  return (
    <div className="stepper" onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => update(value - 1)}><Minus size={14} /></button>
      <input
        type="text" inputMode="numeric" pattern="[0-9]*" value={draft === null ? value : draft} aria-label={label}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const input = event.target.value
          if (!/^\d*$/.test(input)) return
          const quantity = Math.max(min, Math.min(max, Number(input) || 0))
          setDraft(input === '' ? '' : String(Math.min(max, Number(input))))
          update(quantity)
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            setDraft(null)
            update(value + (event.key === 'ArrowUp' ? 1 : -1))
          }
        }}
      />
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => update(value + 1)}><Plus size={14} /></button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Custom date picker                                                  */
/* ------------------------------------------------------------------ */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('days')   // days | months | years
  const [yearStart, setYearStart] = useState(0)
  const [view, setView] = useState(() => { const [y, m] = value.split('-').map(Number); return { y, m: m - 1 } })
  const wrap = useRef(null)
  const pop = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [open])

  useLayoutEffect(() => {
    if (open && pop.current) gsap.fromTo(pop.current, { y: -8, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' })
  }, [open])

  const todayIso = today()
  const [ty, tmo] = todayIso.split('-').map(Number).map((n, i) => (i === 1 ? n - 1 : n))
  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1).getDay()
    const dim = new Date(view.y, view.m + 1, 0).getDate()
    const prev = new Date(view.y, view.m, 0).getDate()
    return Array.from({ length: 42 }, (_, i) => {
      const d = i - first + 1
      if (d < 1) return { d: prev + d, iso: iso(view.m === 0 ? view.y - 1 : view.y, (view.m + 11) % 12, prev + d), out: true }
      if (d > dim) return { d: d - dim, iso: iso(view.m === 11 ? view.y + 1 : view.y, (view.m + 1) % 12, d - dim), out: true }
      return { d, iso: iso(view.y, view.m, d), out: false }
    })
  }, [view])

  const shift = (dm) => setView((v) => {
    const t = v.m + dm
    return { y: v.y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 }
  })
  const pick = (v) => { onChange(v); setOpen(false) }
  const openYears = () => { setYearStart(Math.floor(view.y / 12) * 12); setMode('years') }
  const monthIdx = view.y * 12 + view.m
  const nowIdx = ty * 12 + tmo
  const nextDisabled = mode === 'days' ? monthIdx + 1 > nowIdx : mode === 'months' ? view.y + 1 > ty : yearStart + 12 > ty
  const nextYearDisabled = monthIdx + 12 > nowIdx
  const prevNext = (dir) => {
    if (mode === 'days') shift(dir)
    else if (mode === 'months') setView((v) => ({ ...v, y: v.y + dir }))
    else setYearStart((y) => y + dir * 12)
  }
  const [vy, vm, vd] = value.split('-')

  return (
    <div className="dpk" ref={wrap}>
      <button type="button" className={`dpk-input ${open ? 'open' : ''}`} onClick={() => { setMode('days'); setOpen((o) => !o) }}>
        <CalendarDays size={17} /><span>{vd}-{vm}-{vy}</span><ChevronDown size={16} className="dpk-c" />
      </button>
      {open && (
        <div className="dpk-pop" ref={pop}>
          <div className="dpk-head">
            {mode === 'days' && <button type="button" aria-label="previous year" onClick={() => shift(-12)}><ChevronsLeft size={16} /></button>}
            <button type="button" aria-label="previous" onClick={() => prevNext(-1)}><ChevronLeft size={16} /></button>
            {mode === 'days' && <button type="button" className="dpk-title" onClick={() => setMode('months')}>{MONTHS[view.m]} {view.y} <ChevronDown size={14} /></button>}
            {mode === 'months' && <button type="button" className="dpk-title" onClick={openYears}>{view.y} <ChevronDown size={14} /></button>}
            {mode === 'years' && <b className="dpk-title static">{yearStart} – {yearStart + 11}</b>}
            <button type="button" aria-label="next" disabled={nextDisabled} onClick={() => prevNext(1)}><ChevronRight size={16} /></button>
            {mode === 'days' && <button type="button" aria-label="next year" disabled={nextYearDisabled} onClick={() => shift(12)}><ChevronsRight size={16} /></button>}
          </div>

          {mode === 'days' && (
            <>
              <div className="dpk-grid dpk-dow">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
              <div className="dpk-grid">
                {cells.map((c) => (
                  <button key={c.iso} type="button" disabled={c.iso > todayIso}
                    className={`${c.out ? 'out' : ''} ${c.iso === value ? 'sel' : ''} ${c.iso === todayIso ? 'now' : ''}`}
                    onClick={() => pick(c.iso)}>{c.d}</button>
                ))}
              </div>
            </>
          )}

          {mode === 'months' && (
            <div className="dpk-pick">
              {MONTHS.map((m, i) => (
                <button key={m} type="button" disabled={view.y === ty && i > tmo}
                  className={`${i === view.m ? 'sel' : ''} ${i === Number(vm) - 1 && view.y === Number(vy) ? 'cur' : ''}`}
                  onClick={() => { setView((v) => ({ ...v, m: i })); setMode('days') }}>{m.slice(0, 3)}</button>
              ))}
            </div>
          )}

          {mode === 'years' && (
            <div className="dpk-pick">
              {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => (
                <button key={y} type="button" disabled={y > ty} className={`${y === view.y ? 'sel' : ''} ${y === new Date().getFullYear() ? 'now' : ''}`}
                  onClick={() => { setView((v) => ({ ...v, y })); setMode('months') }}>{y}</button>
              ))}
            </div>
          )}
          <div className="dpk-foot">
            <button type="button" onClick={() => { const [y, m] = todayIso.split('-').map(Number); setView({ y, m: m - 1 }); pick(todayIso) }}>Today</button>
            <button type="button" className="mute" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dispatch page (opens after clicking "Dispatch")                     */
/* ------------------------------------------------------------------ */
const SHIFT_ICON = { 'Third Shift': Moon, 'Second Shift': Sun, 'First Shift': Sunrise, 'Door Step Pickup': Store }

function PersonPicker({ id = 'prepared-by', label = 'Prepared By', value, onChange, error }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrap = useRef(null)
  const trigger = useRef(null)
  const searchInput = useRef(null)
  const firstOption = useRef(null)
  const filtered = PREPARED_BY.filter((person) => person.toLowerCase().includes(query.trim().toLowerCase()))

  const choose = (person) => {
    onChange(person)
    setOpen(false)
    trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    searchInput.current?.focus()
    const closeOutside = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  return (
    <div className={`fl ${error ? 'err' : ''}`}>
      <span id={`${id}-label`}>{label} <i>*</i></span>
      <div className="prepared-picker" ref={wrap} onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      }}>
        <button
          ref={trigger}
          type="button"
          className={`prepared-trigger ${open ? 'open' : ''} ${error ? 'invalid' : ''}`}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-expanded={open}
          aria-controls={open ? `${id}-options` : undefined}
          aria-haspopup="true"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onClick={() => { if (!open) setQuery(''); setOpen((current) => !current) }}
        >
          <span className="prepared-trigger__icon"><User size={18} /></span>
          <span id={`${id}-value`} className={value ? '' : 'placeholder'}>{value || 'Select a person'}</span>
          <ChevronDown size={18} className={open ? 'up' : ''} />
        </button>
        {open && (
          <div className="prepared-options" id={`${id}-options`}>
            <div className="prepared-options__heading">SELECT {label.toUpperCase()}</div>
            <div className="prepared-search">
              <Search size={16} aria-hidden="true" />
              <input
                ref={searchInput}
                type="search"
                aria-label={`Search ${label.toLowerCase()}`}
                placeholder="Search names..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    if (filtered.length === 1) choose(filtered[0])
                  } else if (event.key === 'ArrowDown' && filtered.length) {
                    event.preventDefault()
                    firstOption.current?.focus()
                  }
                }}
              />
            </div>
            <div role="radiogroup" aria-labelledby={`${id}-label`}>
            {filtered.map((person, index) => (
              <label key={person} className={`prepared-option ${value === person ? 'selected' : ''}`}>
                <input
                  ref={index === 0 ? firstOption : undefined}
                  type="radio"
                  name={id}
                  value={person}
                  checked={value === person}
                  onChange={() => choose(person)}
                />
                <span className="prepared-option__avatar"><User size={16} /></span>
                <span className="prepared-option__name">{person}</span>
                {value === person && <Check size={17} className="prepared-option__check" />}
              </label>
            ))}
            {filtered.length === 0 && <div className="prepared-options__empty" role="status">No matching names found.</div>}
            </div>
          </div>
        )}
      </div>
      {error && <small id={`${id}-error`} role="alert">{error}</small>}
    </div>
  )
}

function DispatchForm({ nameOf, rows, dispatchNo, onRemove, onQty, onExtra, onGross, onClose, onSubmit }) {
  const [f, setF] = useState(() => ({ date: today(), shift: '', preparedBy: '', status: 'Planned' }))
  const [errors, setErrors] = useState({})
  const box = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.dp-card', { y: 24, opacity: 0, duration: 0.45, stagger: 0.07, ease: 'power3.out' })
      gsap.from('.dp-side', { x: 28, opacity: 0, duration: 0.5, ease: 'power3.out' })
    }, box)
    return () => ctx.revert()
  }, [])

  const groups = useMemo(() => {
    const m = new Map()
    rows.forEach((r) => { m.set(r.invId, [...(m.get(r.invId) || []), r]) })
    return [...m.values()]
  }, [rows])

  const totalCtn = rows.reduce((s, r) => s + r.dispatched + r.extra, 0)
  const totalExtra = rows.reduce((s, r) => s + r.extra, 0)
  const totalWt = r1(rows.reduce((s, r) => s + r.weight, 0))
  const grossBad = rows.some((r) => r.dispatched + r.extra > 0 && (Number(r.gross) || 0) < r.weight)
  const balanceLeft = rows.reduce((s, r) => s + (r.balance - r.dispatched), 0)
  const balanceWeight = r1(rows.reduce((s, r) => s + (r.balance - r.dispatched) * r.wpc, 0))
  const capLeft = VEHICLE_CAPACITY_KG - totalWt
  const overload = capLeft < 0
  const pct = Math.min(100, (totalWt / VEHICLE_CAPACITY_KG) * 100)

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!f.shift) er.shift = 'Select a shift'
    if (!f.preparedBy) er.preparedBy = 'Select who prepared'
    if (!rows.length) er.rows = 'No items to dispatch'
    else if (totalCtn <= 0) er.rows = 'Enter a dispatch quantity (or click Full dispatch) for at least one item'
    if (overload) er.load = 'Load exceeds vehicle capacity'
    if (grossBad) er.rows = 'Gross weight cannot be less than total weight'
    setErrors(er)
    if (Object.keys(er).length) {
      gsap.fromTo('.dp-side', { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' })
      return
    }
    onSubmit({ ...f, totalCtn, totalWt })
  }
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  return (
    <form className="dp" ref={box} onSubmit={submit}>
      <div className="dp-bar">
        <button type="button" className="df-back" onClick={onClose}><ArrowLeft size={17} /> Back</button>
        <div className="dp-title">
          <div className="dp-ico"><Truck size={22} /></div>
          <div><h2>Dispatch List</h2><span>Set quantities per item, choose shift, then confirm</span></div>
        </div>
        <div className="dp-chips">
          <div className="dp-chip"><span>Dispatch No</span><b>{dispatchNo}</b></div>
          <div className="dp-chip"><span>Invoices</span><b>{groups.length}</b></div>
          <div className="dp-chip"><span>Items</span><b>{rows.length}</b></div>
          <div className="dp-chip hot"><span>Dispatching</span><b>{totalCtn} ctns · {fmt(totalWt)} kg</b></div>
        </div>
      </div>

      <div className="dp-grid">
        {/* ---------------- left: invoices & line items ---------------- */}
        <div className="dp-left">
          <div className="dp-label">Invoices &amp; line items</div>
          {groups.map((g) => {
            const h = g[0]
            const gCtn = g.reduce((s, r) => s + r.dispatched + r.extra, 0)
            const gWt = r1(g.reduce((s, r) => s + r.weight, 0))
            const gGross = r1(g.reduce((s, r) => s + (Number(r.gross) || 0), 0))
            const gBal = g.reduce((s, r) => s + (r.balance - r.dispatched), 0)
            const full = g.every((r) => r.dispatched === r.balance)
            return (
              <section key={h.invId} className="dp-card">
                <div className="dp-chead">
                  <div className="dp-id"><b>{nameOf(h.customer)}</b><span>{h.invId}</span></div>
                  <div className="dp-meta">
                    <span className="tag trans"><Truck size={12} /> {h.transport.replace('Transport ID - ', 'T-')}</span>
                    <span className="mp"><MapPin size={12} /> {h.delivery}</span>
                  </div>
                  <div className="dp-stat"><span>No of CTNS Billed</span><b>{h.inv.items.reduce((s, i) => s + i.boxes, 0)}</b></div>
                  <div className="dp-stat bal"><span>Balance</span><b>{g.reduce((s, r) => s + r.balance, 0)}</b></div>
                  <div className="dp-stat ok"><span>Dispatching</span><b>{gCtn}</b></div>
                  <button type="button" className={`fullbtn ${full ? 'on' : ''}`}
                    onClick={() => g.forEach((r) => { onQty(r, full ? 0 : r.balance); onExtra(r, 0) })}>
                    <i>{full && <Check size={12} />}</i> Full dispatch
                  </button>
                </div>

                <div className="dp-tbl">
                  <div className="dp-th"><span>S.No</span><span>Product</span><span>Packing Location</span><span>Delivery Location</span><span>No of CTNS Billed</span><span>Weight Per CTN (Kgs)</span><span>Balance</span><span>CTNS to dispatch</span><span>Total Weight (Kgs)</span><span>Gross Weight (kg)</span><span>Bal. after</span><span /></div>
                  {g.map((r, ri) => (
                    <div key={r.k} className="dp-tr">
                      <span className="mono">{ri + 1}</span>
                      <span className="pn">{r.product}<em>{r.variant} · {r.it.size} · {r.it.brand} · {r.flavour}</em></span>
                      <span><span className="tag loc">{r.packLoc}</span></span>
                      <span className="dp-delivery">{r.delivery}</span>
                      <span className="mono">{r.billed}</span>
                      <span className="mono">{r.wpc}</span>
                      <span className="mono">{r.balance}</span>
                      <span className="dp-quantities">
                        <Stepper label={`cartons to dispatch for ${r.product} on ${r.invId}`} value={r.dispatched + r.extra} max={Number.MAX_SAFE_INTEGER} onChange={(quantity) => {
                          onQty(r, Math.min(quantity, r.balance))
                          onExtra(r, Math.max(0, quantity - r.balance))
                        }} />
                        <small className="dp-quantity-breakdown">Billed {r.dispatched}{r.extra > 0 && <b> · Extra {r.extra}</b>}</small>
                        <small className="dp-quantity-hint">Type or use + / −</small>
                      </span>
                      <span className="mono hl">{fmt(r.weight)}</span>
                      <span>
                        <input type="number" min={0} step="0.1" className={`gw ${r.dispatched + r.extra > 0 && (Number(r.gross) || 0) < r.weight ? 'bad' : ''}`}
                          value={r.gross} onChange={(e) => onGross(r, e.target.value)} />
                      </span>
                      <span className={`mono chip ${r.balance - r.dispatched > 0 ? 'p' : 'z'}`}>{r.balance - r.dispatched}</span>
                      <span><button type="button" className="rm" aria-label="remove" onClick={() => onRemove(r)}><Trash2 size={15} /></button></span>
                    </div>
                  ))}
                </div>

                <div className="dp-cfoot">
                  <div className="dp-tot"><span>Line total</span><b>{gCtn} ctns</b></div>
                  <div className="dp-tot"><span>Total Weight (Kgs)</span><b>{fmt(gWt)} kg</b></div>
                  <div className="dp-tot"><span>Gross weight</span><b>{fmt(gGross)} kg</b></div>
                  <div className="dp-tot"><span>Bal. after</span><b className={gBal > 0 ? 'p' : 'z'}>{gBal > 0 ? `${gBal} ctns` : 'Nil'}</b></div>
                </div>
              </section>
            )
          })}
          {errors.rows && <small className="bad">{errors.rows}</small>}

          <div className="dp-sum ok"><span>Total dispatching (all invoices)</span><b>{totalCtn} ctns · {fmt(totalWt)} kg</b></div>
          {totalExtra > 0 && <div className="dp-extra-note"><Boxes size={16} /><span>Includes <b>{totalExtra} extra carton{totalExtra === 1 ? '' : 's'}</b> beyond the billed quantities.</span></div>}
          <div className="dp-sum bl"><span>Remaining for selected items</span><b>{balanceLeft} ctns · {fmt(balanceWeight)} kg</b></div>
        </div>

        {/* ---------------- right: dispatch details ---------------- */}
        <aside className="dp-side">
          <div className="dp-side-h">Dispatch Details</div>
          <div className="dp-side-b">
            <div className="kv selected-balance"><span>Remaining selected items</span><b className="bl">{balanceLeft} ctns · {fmt(balanceWeight)} kg</b></div>
            <div className="kv"><span>Vehicle capacity</span><b>{fmt(VEHICLE_CAPACITY_KG)} kg</b></div>
            <div className="kv"><span>Loaded</span><b className="g">{fmt(totalWt)} kg</b></div>
            <div className="kv"><span>Available vehicle capacity</span><b className={overload ? 'r' : 'bl'}>{fmt(capLeft)} kg</b></div>
            <div className="cap-bar"><div className={`cap-fill2 ${overload ? 'bad' : pct > 85 ? 'warn' : ''}`} style={{ width: `${pct}%` }} /></div>
            {errors.load && <small className="bad">{errors.load}</small>}
            <hr />

            <label className="fl ro">Dispatch No<input value={dispatchNo} readOnly /></label>
            <div className="fl"><span>Dispatch Date <i>*</i></span><DatePicker value={f.date} onChange={(v) => setF((x) => ({ ...x, date: v }))} /></div>

            <div className={`fl ${errors.shift ? 'err' : ''}`}>
              <span>Shift <i>*</i></span>
              <div className="tiles">
                {SHIFTS.map((s) => {
                  const Ic = SHIFT_ICON[s]
                  return (
                    <button key={s} type="button" className={`tile ${s === 'Door Step Pickup' ? 'pickup' : ''} ${f.shift === s ? 'on' : ''}`} onClick={() => setF((x) => ({ ...x, shift: s }))}>
                      <Ic size={20} /><span>{s.replace(' Shift', '')}</span>
                    </button>
                  )
                })}
              </div>
              {errors.shift && <small>{errors.shift}</small>}
            </div>

            <PersonPicker
              value={f.preparedBy}
              error={errors.preparedBy}
              onChange={(person) => {
                setF((current) => ({ ...current, preparedBy: person }))
                setErrors((current) => ({ ...current, preparedBy: '' }))
              }}
            />
            <label className="fl">Dispatch Status
              <select value={f.status} onChange={set('status')}>{['Planned', 'Loaded', 'Dispatched'].map((s) => <option key={s}>{s}</option>)}</select>
            </label>

            <div className="confirming"><span>Confirming</span><b>{totalCtn} ctns</b></div>
            <button type="submit" className="confirm" disabled={!rows.length || totalCtn <= 0}><Check size={17} /> Confirm dispatch · {fmt(totalWt)} kg</button>
          </div>
        </aside>
      </div>
    </form>
  )
}


/* ------------------------------------------------------------------ */
/* Success toast: slides in, auto-closes with a progress bar           */
/* ------------------------------------------------------------------ */
const TOAST_SECONDS = 8
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2, c: ['#ffd35c', '#fff', '#ffb27a', '#9be7c4', '#bfe0fb'][i % 5], w: 5 + (i % 3) * 2 }))

function DispatchToast({ data, nameOf, onClose }) {
  const ref = useRef(null)
  const tween = useRef(null)
  const closeRef = useRef(() => {})
  const secRef = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    let closing = false
    closeRef.current = () => {
      if (closing) return
      closing = true
      tween.current?.kill()
      gsap.to(el, { y: 24, scale: 0.94, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: onClose })
    }
    const ctx = gsap.context(() => {
      gsap.from(el, { y: 40, scale: 0.9, opacity: 0, duration: 0.55, ease: 'back.out(1.6)' })
      gsap.fromTo('.tt-ico', { scale: 0 }, { scale: 1, duration: 0.55, delay: 0.1, ease: 'back.out(2.4)' })
      gsap.fromTo('.tt-tick', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, delay: 0.45, ease: 'power2.out' })
      gsap.fromTo('.tt-ring', { scale: 0.7, opacity: 0.7 }, { scale: 2.1, opacity: 0, duration: 1.2, delay: 0.35, ease: 'power2.out' })
      gsap.utils.toArray('.tt-conf').forEach((c, i) => {
        const a = CONFETTI[i].a
        const d = gsap.utils.random(60, 130)
        gsap.fromTo(c, { x: 0, y: 0, scale: 0, rotation: 0, opacity: 1 },
          { x: Math.cos(a) * d, y: Math.sin(a) * d + 24, scale: 1, rotation: gsap.utils.random(-300, 300), opacity: 0, duration: 1.3, delay: 0.4, ease: 'power3.out' })
      })
      gsap.from('.tt-anim', { y: 14, opacity: 0, duration: 0.45, stagger: 0.07, delay: 0.45, ease: 'power2.out' })
      const state = { t: TOAST_SECONDS }
      tween.current = gsap.to(state, {
        t: 0, duration: TOAST_SECONDS, ease: 'none',
        onUpdate: () => {
          if (secRef.current) secRef.current.textContent = String(Math.ceil(state.t))
          gsap.set('.tt-arc', { strokeDashoffset: 1 - state.t / TOAST_SECONDS })
        },
        onComplete: () => closeRef.current(),
      })
    }, ref)
    return () => { tween.current?.kill(); ctx.revert() }
  }, [onClose])

  const shown = data.items.slice(0, 50)
  return (
    <div className="toast-wrap">
      <div className="toast" ref={ref} role="status" onMouseEnter={() => tween.current?.pause()} onMouseLeave={() => tween.current?.resume()}>
        <div className="tt-hero">
          <button type="button" className="tt-x" aria-label="close" onClick={() => closeRef.current()}><X size={16} /></button>
          <div className="tt-burst">
            {CONFETTI.map((c, i) => <i key={i} className="tt-conf" style={{ background: c.c, width: c.w, height: c.w * 1.6 }} />)}
            <div className="tt-ico">
              <span className="tt-ring" />
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#1f8a5a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <path className="tt-tick" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
              </svg>
            </div>
          </div>
          <h3>{data.title || 'Dispatch confirmed'}</h3>
          <div className="tt-no"><Truck size={15} /> {data.no}<em>{data.status}</em></div>
        </div>

        <div className="tt-body">
          <div className="tt-stats tt-anim">
            <div><FileText size={16} /><b><AnimatedNumber value={data.items.length} /></b><span>Invoices</span></div>
            <div><Boxes size={16} /><b><AnimatedNumber value={data.cartons} /></b><span>Cartons</span></div>
            <div><Scale size={16} /><b><AnimatedNumber value={data.weight} decimals={1} /></b><span>Kg</span></div>
          </div>

          <div className="tt-meta tt-anim">
            {(data.meta || [['date', 'Date', data.date], ['shift', 'Shift', data.shift], ['user', 'Prepared by', data.preparedBy]]).map(([ic, label, val]) => {
              const Ic = { date: CalendarDays, shift: Sun, user: User, truck: Truck }[ic]
              return <div key={label}><Ic size={15} /><span>{label}</span><b>{val}</b></div>
            })}
          </div>

          <div className="tt-list tt-anim">
            {shown.map((i) => (
              <div key={i.invId} className="tt-item">
                <span className="av">{i.customer.replace(/\D/g, '').slice(-3) || '#'}</span>
                <div><b>{nameOf(i.customer)}</b><span>{i.invId}</span></div>
                <em className={i.partial ? 'p' : ''}>{i.qty} ctns{i.extra ? ` · ${Math.abs(i.extra)} ${i.extra > 0 ? 'extra' : 'reduced'}` : ''}{i.partial ? ' · partial' : ''}</em>
              </div>
            ))}
            {data.items.length > shown.length && <div className="tt-more">+ {data.items.length - shown.length} more invoice(s)</div>}
          </div>
        </div>

        <div className="tt-foot">
          <div className="tt-count">
            <svg viewBox="0 0 36 36" width="34" height="34">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#e3ebf4" strokeWidth="3" />
              <circle className="tt-arc" cx="18" cy="18" r="15" fill="none" stroke="#2fa66f" strokeWidth="3" strokeLinecap="round"
                pathLength="1" strokeDasharray="1" strokeDashoffset="0" transform="rotate(-90 18 18)" />
            </svg>
            <b ref={secRef}>{TOAST_SECONDS}</b>
          </div>
          <span>Closing automatically<br /><small>Hover to pause</small></span>
          <button type="button" className="tt-btn" onClick={() => closeRef.current()}>Done</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Animated empty state                                                */
/* ------------------------------------------------------------------ */
const EMPTY = {
  search: { title: (q) => `No results for “${q}”`, sub: 'Try a different invoice number, customer or transport.' },
  pending: { title: () => 'All caught up!', sub: 'Every invoice has been dispatched. New invoices will appear here automatically.' },
  partial: { title: () => 'No partial dispatches', sub: 'Invoices that are only partly dispatched will show up here.' },
  all: { title: () => 'No invoices found', sub: 'There are no invoices to show right now.' },
}

function EmptyState({ query, tab, onClear, onTab }) {
  const ref = useRef(null)
  const kind = query ? 'search' : tab
  const searching = kind === 'search'

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.es-in', { y: 18, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'power3.out' })
      gsap.to('.es-board', { y: -6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      gsap.to('.es-shadow', { scaleX: 0.9, opacity: 0.6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: 'center' })
      gsap.utils.toArray('.es-fbox').forEach((b, i) => gsap.to(b, { y: i ? 9 : -9, rotation: i ? -8 : 8, duration: 2.6 + i, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: 'center' }))
      gsap.utils.toArray('.es-spark').forEach((sp, i) => gsap.fromTo(sp, { scale: 0, rotation: 0, opacity: 0 },
        { scale: 1, rotation: 90, opacity: 1, duration: 0.9, ease: 'back.out(2)', repeat: -1, repeatDelay: 1.2, yoyo: true, delay: i * 0.45, transformOrigin: 'center' }))
      if (searching) {
        gsap.to('.es-lens', { keyframes: [{ x: -34, y: -4 }, { x: -34, y: 30 }, { x: 4, y: 52 }, { x: 4, y: 8 }], duration: 6, ease: 'sine.inOut', repeat: -1, yoyo: true })
      } else {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.6 })
        gsap.utils.toArray('.es-tick').forEach((t, i) => tl.fromTo(t, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out' }, 0.5 + i * 0.55))
        gsap.utils.toArray('.es-chk').forEach((c, i) => tl.fromTo(c, { fill: '#fff' }, { fill: '#2fa66f', duration: 0.25 }, 0.5 + i * 0.55))
        tl.to('.es-tick', { opacity: 0, duration: 0.3 }, '+=1.8').to('.es-chk', { fill: '#fff', duration: 0.3 }, '<').set('.es-tick', { opacity: 1 })
      }
    }, ref)
    return () => ctx.revert()
  }, [kind, searching])

  const copy = EMPTY[kind]
  return (
    <div className="es" ref={ref}>
      <svg className="es-in" viewBox="0 0 240 170" width="260" height="184" aria-hidden="true">
        <ellipse className="es-shadow" cx="120" cy="158" rx="70" ry="6" fill="rgba(20,50,79,.14)" />
        <g className="es-fbox">
          <g transform="translate(14 78)"><path d="M0 8l16-8 16 8v18l-16 8-16-8z" fill="#fdeadb" stroke="#e8650f" strokeWidth="2.5" strokeLinejoin="round" /><path d="M0 8l16 8 16-8M16 16v18" fill="none" stroke="#e8650f" strokeWidth="2" /></g>
        </g>
        <g className="es-fbox">
          <g transform="translate(194 52)"><path d="M0 6l12-6 12 6v14l-12 6-12-6z" fill="#e4f0fc" stroke="#2d7fd3" strokeWidth="2.5" strokeLinejoin="round" /><path d="M0 6l12 6 12-6M12 12v14" fill="none" stroke="#2d7fd3" strokeWidth="2" /></g>
        </g>
        {[[40, 34, '#e8650f'], [200, 118, '#2fa66f'], [188, 20, '#2d7fd3'], [30, 130, '#8b45b0']].map(([x, y, c], i) => (
          <path key={i} className="es-spark" transform={`translate(${x} ${y})`} d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill={c} />
        ))}
        <g className="es-board">
          <rect x="62" y="16" width="116" height="132" rx="14" fill="#fff" stroke="#14324f" strokeWidth="3" />
          <rect x="96" y="7" width="48" height="18" rx="7" fill="#e8650f" />
          <circle cx="120" cy="16" r="3" fill="#fff" />
          {[50, 82, 114].map((y, i) => (
            <g key={y}>
              <rect className="es-chk" x="78" y={y} width="20" height="20" rx="6" fill="#fff" stroke="#9fb3c8" strokeWidth="2.5" />
              {!searching && <path className="es-tick" d={`M82 ${y + 10}l4.5 4.5L94 ${y + 6}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />}
              <rect x="108" y={y + 3} width={52 - i * 8} height="7" rx="3.5" fill="#e3ebf4" />
              <rect x="108" y={y + 13} width={34 - i * 4} height="5" rx="2.5" fill="#f0f4f9" />
            </g>
          ))}
          {searching && (
            <g className="es-lens">
              <circle cx="132" cy="92" r="20" fill="rgba(255,255,255,.55)" stroke="#e8650f" strokeWidth="4" />
              <line x1="147" y1="107" x2="162" y2="122" stroke="#e8650f" strokeWidth="6" strokeLinecap="round" />
              <path d="M124 86q8-8 16 0" fill="none" stroke="#e8650f" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
            </g>
          )}
        </g>
      </svg>

      <h3 className="es-in">{copy.title(query)}</h3>
      <p className="es-in">{copy.sub}</p>
      <div className="es-actions es-in">
        {searching && <button type="button" className="es-btn pri" onClick={onClear}><X size={15} /> Clear search</button>}
        {!searching && tab !== 'all' && <button type="button" className="es-btn pri" onClick={() => onTab('all')}><ListChecks size={15} /> View all invoices</button>}
        {!searching && tab === 'pending' && <button type="button" className="es-btn" onClick={() => onTab('partial')}>Partially dispatched</button>}
        {!searching && tab === 'partial' && <button type="button" className="es-btn" onClick={() => onTab('pending')}>Show pending</button>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shipment tab: pick dispatched invoices and enter LR numbers         */
/* ------------------------------------------------------------------ */
function ShipmentView({ nameOf, dispatches, awaitingCheck, onCheck, onLr, onShip }) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('pending')   // pending | shipped | all
  const [sel, setSel] = useState({})
  const [missing, setMissing] = useState({})
  const [alertNo, setAlertNo] = useState(0)   // 0 = hidden; a new number restarts the countdown
  const ref = useRef(null)

  const all = useMemo(() => dispatches.flatMap((d) => d.rows.map((r) => ({ ...r, d }))), [dispatches])
  const pendingRows = all.filter((r) => !r.shipped)

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return dispatches.map((d) => ({
      ...d,
      rows: d.rows.filter((r) => {
        if (tab === 'pending' && r.shipped) return false
        if (tab === 'shipped' && !r.shipped) return false
        if (!q) return true
        return [d.no, r.invId, r.customer, nameOf(r.customer), r.transport, r.delivery, r.lr, d.shift].some((x) => x.toLowerCase().includes(q))
      }),
    })).filter((d) => d.rows.length)
  }, [dispatches, query, tab, nameOf])

  const chosen = all.filter((r) => sel[r.id] && !r.shipped)
  const sCtn = chosen.reduce((s, r) => s + r.ctns, 0)
  const sWt = r1(chosen.reduce((s, r) => s + r.weight, 0))
  const missingRows = chosen.filter((r) => missing[r.id])
  const missCount = missingRows.length
  const lrInput = (id) => ref.current.querySelector(`[data-lr="${id}"]`)
  const showLr = (id) => lrInput(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.sh-top > *', { y: -14, opacity: 0, duration: 0.45, stagger: 0.07, ease: 'power3.out' })
    }, ref)
    return () => ctx.revert()
  }, [])
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.sh-card', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' })
    }, ref)
    return () => ctx.revert()
  }, [tab, query])

  const toggle = (id) => setSel((s) => { const n = { ...s }; if (n[id]) delete n[id]; else n[id] = true; return n })
  const dState = (d) => {
    const open = d.rows.filter((r) => !r.shipped)
    const n = open.filter((r) => sel[r.id]).length
    return !n ? 'none' : n === open.length ? 'all' : 'some'
  }
  const toggleDispatch = (d) => {
    const st = dState(d)
    setSel((s) => { const n = { ...s }; d.rows.filter((r) => !r.shipped).forEach((r) => { if (st === 'all') delete n[r.id]; else n[r.id] = true }); return n })
  }
  const selectAll = () => setSel((s) => { const n = { ...s }; groups.forEach((d) => d.rows.forEach((r) => { if (!r.shipped) n[r.id] = true })); return n })

  const ship = () => {
    const miss = {}
    chosen.forEach((r) => { if (!r.lr.trim()) miss[r.id] = true })
    setMissing(miss)
    const [first] = Object.keys(miss)
    if (first) {
      setAlertNo((n) => n + 1)
      showLr(first)
      return
    }
    onShip(chosen)
    setSel({})
  }

  return (
    <div ref={ref}>
      <div className="sh-top">
        <header className="dw-header">
          <div className="dw-brand">
            <div className="dw-logo"><PackageCheck size={22} /></div>
            <div><h1>Shipment</h1><p>Select checked invoices, enter the LR number and ship</p></div>
          </div>
          <div className="dw-kpis">
            <div className="dw-kpi blue"><FileText size={18} /><div><b>{pendingRows.length}</b><span>Awaiting LR</span></div></div>
            <div className="dw-kpi orange"><Boxes size={18} /><div><b>{pendingRows.reduce((s, r) => s + r.ctns, 0)}</b><span>Cartons to ship</span></div></div>
            <div className="dw-kpi green"><Check size={18} /><div><b>{chosen.length}</b><span>Selected now</span></div></div>
          </div>
        </header>
        <div className="dw-toolbar">
          <div className="dw-search">
            <Search size={16} />
            <input placeholder="Search dispatch, invoice, customer, LR…" value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="clear"><X size={14} /></button>}
          </div>
          <div className="dw-tabs">
            {[['pending', 'Awaiting LR'], ['shipped', 'Shipped'], ['all', 'All']].map(([k, l]) => (
              <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <div className="dw-bulk">
            <button type="button" className="ghost" onClick={selectAll}><ListChecks size={15} /> Select all shown</button>
            <button type="button" className="ghost" onClick={() => { setSel({}); setMissing({}) }} disabled={!chosen.length}><RotateCcw size={15} /> Clear</button>
          </div>
        </div>
      </div>

      <div className="dw-list">
        {groups.length === 0 && (
          <div className="es">
            <h3>{tab === 'pending' ? 'No shipments waiting' : 'Nothing to show'}</h3>
            <p>{awaitingCheck > 0 ? `${awaitingCheck} invoice${awaitingCheck === 1 ? ' is' : 's are'} still waiting for dispatch check.` : tab === 'pending' ? 'Every dispatch has an LR number. New dispatches will appear here.' : 'No dispatches match your filters.'}</p>
            <div className="es-actions">
              {awaitingCheck > 0 && <button type="button" className="es-btn pri" onClick={onCheck}><ListChecks size={15} /> Go to Check</button>}
              {tab !== 'all' && <button type="button" className="es-btn" onClick={() => setTab('all')}>View all</button>}
            </div>
          </div>
        )}
        {groups.map((d) => {
          const st = dState(d)
          const done = d.rows.filter((r) => r.shipped).length
          return (
            <section key={d.no} className={`sh-card ${st !== 'none' ? 'picked' : ''}`}>
              <div className="sh-head">
                <button type="button" className={`chk ${st}`} disabled={d.rows.every((r) => r.shipped)} aria-label="select dispatch" onClick={() => toggleDispatch(d)}>
                  {st === 'all' && <Check size={14} />}{st === 'some' && <Minus size={14} />}
                </button>
                <div className="sh-no"><b>{d.no}</b><span><CalendarDays size={12} /> {d.date}</span></div>
                <span className="tag trans">{d.shift}</span>
                <span className="sh-by"><em className="sh-prepared"><User size={13} /> Prepared by {d.preparedBy}</em>
                  {d.rows.some((r) => r.checkedBy) && <em className="sh-checked"><CircleCheck size={13} /> Checked by {[...new Set(d.rows.map((r) => r.checkedBy).filter(Boolean))].join(', ')}</em>}
                </span>
                <div className="sh-sum"><b>{d.rows.reduce((s, r) => s + r.ctns, 0)}</b><span>ctns</span></div>
                <div className="sh-sum"><b>{fmt(d.rows.reduce((s, r) => s + r.weight, 0))}</b><span>kg</span></div>
                <span className={`tag ${done === d.rows.length ? 'paid' : 'credit'}`}>{done} / {d.rows.length} shipped</span>
              </div>
              <div className="sh-th"><span /><span>Party Name</span><span>Invoice</span><span>Packing Location</span><span>No of CTNS Desp.</span><span>Total Weight (Kgs)</span><span>Gross Weight (kg)</span><span>Transport</span><span>Delivery Location</span><span>LR Number</span><span>Status</span></div>
              {d.rows.map((r) => (
                <div key={r.id} className={`sh-tr ${sel[r.id] && !r.shipped ? 'on' : ''} ${r.shipped ? 'off' : ''}`}>
                  <button type="button" disabled={r.shipped} className={`chk ${sel[r.id] && !r.shipped ? 'all' : 'none'}`} aria-label="select invoice" onClick={() => toggle(r.id)}>
                    {sel[r.id] && !r.shipped && <Check size={14} />}
                  </button>
                  <PartyCell id={r.customer} nameOf={nameOf} />
                  <span className="b">{r.invId}</span>
                  <span><span className="tag loc">{r.packLoc}</span></span>
                  <span className="mono">{r.ctns}{r.extraCtns > 0 && <small className="extra-detail">incl. {r.extraCtns} extra</small>}</span>
                  <span className="mono">{fmt(r.weight)}</span>
                  <span className="mono">{fmt(r.gross)}</span>
                  <span className="sm">{r.transport}</span>
                  <span className="sm">{r.delivery}</span>
                  <span>
                    <input data-lr={r.id} className={`lrin ${missing[r.id] ? 'bad' : ''}`} placeholder="Enter LR no." value={r.lr} readOnly={r.shipped}
                      onChange={(e) => { onLr(d.no, r.id, e.target.value); if (missing[r.id]) setMissing((m) => { const n = { ...m }; delete n[r.id]; return n }) }}
                      onFocus={() => { if (!r.shipped) setSel((s) => ({ ...s, [r.id]: true })) }} />
                  </span>
                  <span>{r.shipped ? <em className="st ok"><CircleCheck size={13} /> Shipped {r.shippedOn}</em> : <em className="st wait">Awaiting LR</em>}</span>
                </div>
              ))}
            </section>
          )
        })}
      </div>

      {chosen.length > 0 && (
        <div className="actbar">
          <div className="act-stats">
            <span><b>{chosen.length}</b> invoice{chosen.length === 1 ? '' : 's'}</span><i />
            <span><b>{sCtn}</b> cartons</span><i />
            <span><b>{fmt(sWt)}</b> kg</span>
          </div>
          <button type="button" className="act-clear" onClick={() => { setSel({}); setMissing({}) }}>Clear</button>
          <button type="button" className="act-go" onClick={ship}>Ship <Send size={16} /></button>
        </div>
      )}

      {alertNo > 0 && missCount > 0 && <CornerAlert
        key={alertNo}
        title="LR number is missing"
        message={`Enter the LR number for ${missCount} invoice${missCount === 1 ? '' : 's'} before shipping.`}
        action="Enter LR number"
        onAction={() => { showLr(missingRows[0].id); lrInput(missingRows[0].id)?.focus({ preventScroll: true }) }}
        onClose={() => setAlertNo(0)}
      />}
    </div>
  )
}

/* Bottom-right alert; the bar along its foot is the countdown (paused on hover). */
function CornerAlert({ title, message, action, onAction, onClose }) {
  return (
    <div className="snack" role="alert">
      <div className="snack__ico"><AlertTriangle size={19} /></div>
      <div className="snack__text">
        <b>{title}</b>
        <span>{message}</span>
        <button type="button" onClick={onAction}>{action}</button>
      </div>
      <button type="button" className="snack__x" aria-label="Close" onClick={onClose}><X size={15} /></button>
      <i className="snack__time" onAnimationEnd={onClose} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dispatch check: verify, add extra cartons, then move to shipment    */
/* ------------------------------------------------------------------ */
const EMPTY_CHECK_FILTER = { shift: '', customer: '', transaction: '', unit: '', payment: '', pickup: '', delivery: '', transport: '' }
const PAYMENT = {
  P: { label: 'Paid', cls: 'paid', Icon: CircleCheck },
  C: { label: 'Credit', cls: 'credit', Icon: Wallet },
  E: { label: 'Exchange', cls: 'exchange', Icon: RotateCcw },
}
function PaymentTag({ code, short }) {
  const p = PAYMENT[code]
  if (!p) return <span className="muted">—</span>
  if (short) return <span className={`tag ${p.cls} pay-letter`} title={p.label}>{code}</span>
  return <span className={`tag ${p.cls}`}><p.Icon size={12} /> {p.label}</span>
}

function DispatchCheckView({ nameOf, invoices, paymentOf, transactionOf, unitOf, dispatches, onComplete, onShipment }) {
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState({})
  const [extra, setExtra] = useState({})
  const [checkedBy, setCheckedBy] = useState('')
  const [alertNo, setAlertNo] = useState(0)   // 0 = hidden; a new number restarts the countdown
  const [closed, setClosed] = useState({})     // collapsed locations / clients { key: true }
  const [filter, setFilter] = useState(EMPTY_CHECK_FILTER)
  const ref = useRef(null)

  const all = useMemo(() => dispatches.flatMap((d) => d.rows.map((r) => ({ ...r, d }))), [dispatches])
  const editable = all.filter((r) => !r.shipped && !r.checked)
  const checkedCount = all.filter((r) => r.checked && !r.shipped).length
  // shift -> pick-up location -> client -> invoices (one card per shift + location)
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const byLocation = new Map()
    all.forEach((r) => {
      if (r.shipped || r.checked) return
      if (filter.shift && r.d.shift !== filter.shift) return
      if (filter.customer && r.customer !== filter.customer) return
      if (filter.transaction && transactionOf(r.invId) !== filter.transaction) return
      if (filter.unit && unitOf(r.invId) !== filter.unit) return
      if (filter.payment && paymentOf(r.invId) !== filter.payment) return
      if (filter.pickup && (r.pickupLocation || 'Pick-up location not set') !== filter.pickup) return
      if (filter.delivery && r.delivery !== filter.delivery) return
      if (filter.transport && r.transport !== filter.transport) return
      if (q && ![r.d.no, r.d.shift, r.invId, r.customer, nameOf(r.customer), r.pickupLocation, r.transport, r.delivery].some((value) => (value || '').toLowerCase().includes(q))) return
      const key = `${r.d.shift}\u0000${r.pickupLocation || 'Pick-up location not set'}`
      byLocation.set(key, [...(byLocation.get(key) || []), r])
    })
    const rank = (name) => { const i = SHIFTS.indexOf(name); return i < 0 ? 99 : i }
    return [...byLocation.entries()].map(([key, rows]) => { const [shiftName, location] = key.split('\u0000'); return [shiftName, location, rows] })
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1].localeCompare(b[1])).map(([shiftName, location, rows]) => {
      const byClient = new Map()
      rows.forEach((r) => byClient.set(r.customer, [...(byClient.get(r.customer) || []), r]))
      const clients = [...byClient.entries()].map(([customer, items]) => ({ customer, rows: items })).sort((a, b) => nameOf(a.customer).localeCompare(nameOf(b.customer)))
      return { shift: shiftName, location, rows, clients }
    })
  }, [all, query, nameOf, paymentOf, transactionOf, unitOf, filter])
  const shifts = useMemo(() => groups.reduce((list, card) => {
    const last = list[list.length - 1]
    if (last && last.shift === card.shift) last.cards.push(card)
    else list.push({ shift: card.shift, cards: [card] })
    return list
  }, []), [groups])
  // every value the user could pick, not only the ones that currently have invoices waiting
  const uniq = (fromInvoices, fromRows) => [...new Set([...invoices.map(fromInvoices), ...all.map(fromRows)].filter(Boolean))].sort()
  const opt = (label, list) => [{ id: '', name: label }, ...list.map((v) => ({ id: v, name: v }))]
  const filterOptions = {
    shift: opt('All shifts', SHIFTS),
    customer: [{ id: '', name: 'All customers' }, ...uniq((i) => i.customer, (r) => r.customer).map((id) => ({ id, name: nameOf(id), detail: id })).sort((x, y) => x.name.localeCompare(y.name))],
    transaction: opt('All transactions', uniq((i) => i.transaction, () => '')),
    unit: opt('All units', uniq((i) => i.unit, () => '')),
    payment: [{ id: '', name: 'All payment statuses' }, ...Object.entries(PAYMENT).map(([id, p]) => ({ id, name: p.label }))],
    pickup: opt('All pickup locations', uniq((i) => i.pickupLocation, (r) => r.pickupLocation)),
    delivery: opt('All delivery locations', uniq((i) => i.delivery, (r) => r.delivery)),
    transport: opt('All transports', uniq((i) => i.transport, (r) => r.transport)),
  }
  const hasFilter = Object.values(filter).some(Boolean)
  const setFilterField = (field, value) => setFilter((current) => ({ ...current, [field]: value }))
  const chosen = editable.filter((r) => sel[r.id])
  const changeOf = (r) => (sel[r.id] ? extra[r.id] || 0 : 0)   // actual minus planned
  const extraTotal = chosen.reduce((sum, r) => sum + changeOf(r), 0)
  const estimatedWeight = r1(chosen.reduce((sum, r) => sum + (changeOf(r) * (r.ctns ? r.weight / r.ctns : 0)), 0))

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.check-top > *', { y: -14, opacity: 0, duration: 0.45, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' })
    }, ref)
    return () => ctx.revert()
  }, [])
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.check-card', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' })
    }, ref)
    return () => ctx.revert()
  }, [query])

  const toggle = (id) => setSel((current) => {
    const next = { ...current }
    if (next[id]) delete next[id]
    else next[id] = true
    return next
  })
  const flip = (id) => setClosed((current) => ({ ...current, [id]: !current[id] }))
  const stop = (handler) => (event) => { event.stopPropagation(); handler() }
  // ticking a location or a client ticks every invoice under it
  const stateOf = (rows) => {
    const count = rows.filter((r) => sel[r.id]).length
    return !count ? 'none' : count === rows.length ? 'all' : 'some'
  }
  const toggleRows = (rows) => {
    const state = stateOf(rows)
    setSel((current) => {
      const next = { ...current }
      rows.forEach((r) => { if (state === 'all') delete next[r.id]; else next[r.id] = true })
      return next
    })
  }
  const selectAll = () => setSel((current) => {
    const next = { ...current }
    groups.forEach((group) => group.rows.forEach((row) => { next[row.id] = true }))
    return next
  })
  // carton change per invoice row: positive adds extra cartons, negative reduces the dispatched quantity
  const updateExtra = (id, quantity) => {
    setSel((current) => ({ ...current, [id]: true }))
    setExtra((current) => ({ ...current, [id]: quantity }))
  }
  const clearSelection = () => { setSel({}); setExtra({}); setAlertNo(0) }
  const completeCheck = () => {
    if (!checkedBy) {
      setAlertNo((n) => n + 1)
      ref.current.querySelector('.check-by').scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    onComplete(chosen.map((row) => ({ row, qty: Number(extra[row.id]) || 0 })), checkedBy)
  }

  return (
    <div ref={ref}>
      <div className="check-top">
        <header className="dw-header">
          <div className="dw-brand">
            <div className="dw-logo"><ListChecks size={22} /></div>
            <div><h1>Dispatch check</h1><p>Verify invoices, adjust the carton count if needed, then send them to shipment</p></div>
          </div>
          <div className="dw-kpis">
            <div className="dw-kpi blue"><FileText size={18} /><div><b>{editable.length}</b><span>Waiting for check</span></div></div>
            <div className="dw-kpi orange"><Boxes size={18} /><div><b>{signed(extraTotal)}</b><span>Carton difference</span></div></div>
            <div className="dw-kpi green"><Check size={18} /><div><b>{chosen.length}</b><span>Selected now</span></div></div>
          </div>
        </header>
        <div className="dw-toolbar">
          <div className="dw-search">
            <Search size={16} />
            <input placeholder="Search customer, invoice, pick-up location…" value={query} onChange={(event) => setQuery(event.target.value)} />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
          </div>
          <div className="check-help"><ListChecks size={15} /> Select who checked, tick the invoices, then confirm.</div>
          <div className="dw-bulk">
            <button type="button" className="ghost" onClick={selectAll} disabled={!groups.length}><ListChecks size={15} /> Select all shown</button>
            <button type="button" className="ghost" onClick={clearSelection} disabled={!chosen.length}><RotateCcw size={15} /> Clear</button>
          </div>
          <div className="invoice-filters">
            <div className="invoice-filters__heading">
              <div><ListFilter size={16} /><b>Filter invoices</b><span>Narrow down what is waiting for check</span></div>
              <button type="button" onClick={() => setFilter(EMPTY_CHECK_FILTER)} disabled={!hasFilter}><RotateCcw size={14} /> Reset filters</button>
            </div>
            <div className="invoice-filters__grid">
              <SearchableFilter filterKey="chk-shift" label="Shift" icon={Sun} value={filter.shift} onChange={(v) => setFilterField('shift', v)} options={filterOptions.shift} />
              <SearchableFilter filterKey="chk-customer" label="Customer" icon={User} value={filter.customer} onChange={(v) => setFilterField('customer', v)} options={filterOptions.customer} />
              <SearchableFilter filterKey="chk-transaction" label="Transaction" icon={FileText} value={filter.transaction} onChange={(v) => setFilterField('transaction', v)} options={filterOptions.transaction} />
              <SearchableFilter filterKey="chk-unit" label="Unit" icon={Boxes} value={filter.unit} onChange={(v) => setFilterField('unit', v)} options={filterOptions.unit} />
              <SearchableFilter filterKey="chk-payment" label="Payment status" icon={Wallet} value={filter.payment} onChange={(v) => setFilterField('payment', v)} options={filterOptions.payment} />
              <SearchableFilter filterKey="chk-pickup" label="Pickup location" icon={MapPin} value={filter.pickup} onChange={(v) => setFilterField('pickup', v)} options={filterOptions.pickup} />
              <SearchableFilter filterKey="chk-delivery" label="Delivery location" icon={MapPin} value={filter.delivery} onChange={(v) => setFilterField('delivery', v)} options={filterOptions.delivery} />
              <SearchableFilter filterKey="chk-transport" label="Transport" icon={Truck} value={filter.transport} onChange={(v) => setFilterField('transport', v)} options={filterOptions.transport} />
            </div>
          </div>
        </div>
      </div>

      {editable.length > 0 && <div className={`check-by ${checkedBy ? 'done' : ''} ${alertNo > 0 && !checkedBy ? 'warn' : ''}`}>
        <div className="check-by__lead">
          <span className="check-by__ic"><ShieldCheck size={22} /></span>
          <div><b>Verification</b><small>Who checked these cartons?</small></div>
        </div>
        <PersonPicker
          id="checked-by" label="Checked By" value={checkedBy} error={alertNo > 0 ? 'Select who checked' : ''}
          onChange={(person) => { setCheckedBy(person); setAlertNo(0) }}
        />
        <div className="check-by__state">
          {checkedBy
            ? <><em className="ok"><Check size={14} /> Verified by {checkedBy}</em><span>Tick the invoices and confirm to move them to <b>Shipment</b>.</span></>
            : <><em className="req">Required</em><span>Select the person before moving invoices to <b>Shipment</b>. Changing the carton count is optional.</span></>}
        </div>
      </div>}

      <div className="dw-list">
        {!groups.length && <div className="es">
          <h3>{query.trim() || hasFilter ? 'No matching invoices' : 'Nothing waiting for check'}</h3>
          <p>{query.trim() || hasFilter ? 'Try a different search or filter.' : 'New dispatches will appear here before they can be shipped.'}</p>
          {checkedCount > 0 && <div className="es-actions"><button type="button" className="es-btn pri" onClick={onShipment}>Go to Shipment <ArrowRight size={15} /></button></div>}
        </div>}
        {shifts.map((sg) => {
          const shiftRows = sg.cards.flatMap((g) => g.rows)
          const shiftId = `sh:${sg.shift}`
          const shiftShut = !!closed[shiftId]
          const ShiftIcon = SHIFT_ICON[sg.shift] || Sun
          const shiftState = stateOf(shiftRows)
          const shiftPlanned = shiftRows.reduce((sum, row) => sum + row.ctns, 0)
          const shiftDifference = shiftRows.reduce((sum, row) => sum + changeOf(row), 0)
          return (
          <section key={sg.shift} className={`check-shiftgroup ${shiftShut ? 'shut' : ''}`}>
            <div className="check-shift clickable" onClick={() => flip(shiftId)}>
              <button type="button" className={`chk ${shiftState}`} aria-label={`Select all invoices in ${sg.shift}`} onClick={stop(() => toggleRows(shiftRows))}>
                {shiftState === 'all' && <Check size={14} />}{shiftState === 'some' && <Minus size={14} />}
              </button>
              <span className="check-shift__ic"><ShiftIcon size={20} /></span>
              <div className="sh-no"><b>{sg.shift}</b><span>Shift</span></div>
              <span className="check-counts">{sg.cards.length} pick-up location{sg.cards.length === 1 ? '' : 's'} · {shiftRows.length} invoice{shiftRows.length === 1 ? '' : 's'}</span>
              <div className="sh-sum"><b>{shiftPlanned}</b><span>planned</span></div>
              <div className="sh-sum"><b>{shiftPlanned + shiftDifference}</b><span>actual</span></div>
              <div className="sh-sum"><b>{signed(shiftDifference)}</b><span>difference</span></div>
              <button type="button" className="check-caret" aria-expanded={!shiftShut} aria-label={`${shiftShut ? 'Expand' : 'Collapse'} ${sg.shift}`} onClick={stop(() => flip(shiftId))}><ChevronDown size={20} /></button>
            </div>
            {!shiftShut && <div className="check-shiftbody">
            {sg.cards.map((group) => {
          const state = stateOf(group.rows)
          const planned = group.rows.reduce((sum, row) => sum + row.ctns, 0)
          const difference = group.rows.reduce((sum, row) => sum + changeOf(row), 0)
          const locationId = `loc:${group.shift}:${group.location}`
          const shut = !!closed[locationId]
          return (
            <section key={group.location} className={`check-card ${state !== 'none' ? 'picked' : ''} ${shut ? 'shut' : ''}`}>
              <div className="check-head clickable" onClick={() => flip(locationId)}>
                <button type="button" className={`chk ${state}`} aria-label={`Select all invoices at ${group.location}`} onClick={stop(() => toggleRows(group.rows))}>
                  {state === 'all' && <Check size={14} />}{state === 'some' && <Minus size={14} />}
                </button>
                <span className="check-pin"><MapPin size={20} /></span>
                <div className="sh-no"><b>{group.location}</b><span>Pick-up location · {group.shift}</span></div>
                <span className="check-counts">{group.clients.length} client{group.clients.length === 1 ? '' : 's'} · {group.rows.length} invoice{group.rows.length === 1 ? '' : 's'}</span>
                <div className="sh-sum"><b>{planned}</b><span>planned</span></div>
                <div className="sh-sum"><b>{planned + difference}</b><span>actual</span></div>
                <div className="sh-sum"><b>{signed(difference)}</b><span>difference</span></div>
                <button type="button" className="check-caret" aria-expanded={!shut} aria-label={`${shut ? 'Expand' : 'Collapse'} ${group.location}`} onClick={stop(() => flip(locationId))}><ChevronDown size={20} /></button>
              </div>
              {!shut && <div className="check-th"><span /><span>Invoice</span><span>Dispatch</span><span>Packing location</span><span>Payment status</span><span>Delivery location</span><span>Transport</span><span>Dispatch planned</span><span>Actually dispatched</span><span>Difference</span><span>Total weight (kgs)</span><span>Gross weight (kg)</span></div>}
              {!shut && group.clients.map((client) => {
                const clientState = stateOf(client.rows)
                const name = nameOf(client.customer)
                const clientId = `cl:${group.shift}:${group.location}:${client.customer}`
                const clientShut = !!closed[clientId]
                return (
                  <Fragment key={client.customer}>
                    <div className={`check-client clickable ${clientState !== 'none' ? 'on' : ''}`} onClick={() => flip(clientId)}>
                      <button type="button" className={`chk ${clientState}`} aria-label={`Select all invoices of ${name}`} onClick={stop(() => toggleRows(client.rows))}>
                        {clientState === 'all' && <Check size={14} />}{clientState === 'some' && <Minus size={14} />}
                      </button>
                      <span className="check-client__av">{name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || '#'}</span>
                      <div><b>{name}</b>{name !== client.customer && <small>{client.customer}</small>}</div>
                      <span className="tag trans">{client.rows.length} invoice{client.rows.length === 1 ? '' : 's'} · {client.rows.reduce((sum, row) => sum + row.ctns, 0)} ctns</span>
                      <button type="button" className="check-caret small" aria-expanded={!clientShut} aria-label={`${clientShut ? 'Expand' : 'Collapse'} ${name}`} onClick={stop(() => flip(clientId))}><ChevronDown size={18} /></button>
                    </div>
                    {!clientShut && client.rows.map((row) => {
                      const added = changeOf(row)
                      const selected = !!sel[row.id]
                      const perCtn = row.ctns ? (row.weight || 0) / row.ctns : 0
                      const grossPerCtn = row.ctns ? (Number(row.gross) || 0) / row.ctns : 0
                      return (
                        <div key={row.id} className={`check-tr ${selected ? 'on' : ''}`}>
                          <button type="button" className={`chk ${selected ? 'all' : 'none'}`} aria-label={`Select ${row.invId}`} onClick={() => toggle(row.id)}>{selected && <Check size={14} />}</button>
                          <span className="b">{row.invId}</span>
                          <span className="l">{row.d.no}<small>{row.d.date} · {row.d.shift}</small></span>
                          <span><span className="tag loc">{row.packLoc}</span></span>
                          <span><PaymentTag short code={paymentOf(row.invId)} /></span>
                          <span className="sm"><MapPin size={14} /> {row.delivery}</span>
                          <span className="sm">{row.transport}</span>
                          <span className="mono">{row.ctns}{row.extraCtns > 0 && <small className="extra-detail">incl. {row.extraCtns} extra</small>}</span>
                          <span className="check-qty"><Stepper label={`cartons actually dispatched for ${row.invId}`} value={row.ctns + added} min={Math.min(1, row.ctns)} max={Number.MAX_SAFE_INTEGER} onChange={(quantity) => updateExtra(row.id, quantity - row.ctns)} /></span>
                          <span><em className={`check-diff ${added > 0 ? 'more' : added < 0 ? 'less' : ''}`}>{signed(added)}</em></span>
                          <span className="mono">{fmt(r1(perCtn * (row.ctns + added)))}</span>
                          <span className="mono">{fmt(r1(grossPerCtn * (row.ctns + added)))}</span>
                        </div>
                      )
                    })}
                  </Fragment>
                )
              })}
            </section>
          )
            })}
            </div>}
          </section>
          )
        })}
      </div>

      {chosen.length > 0 && <div className="actbar">
        <div className="act-stats">
          <span><b>{chosen.length}</b> invoice{chosen.length === 1 ? '' : 's'}</span><i />
          <span><b>{signed(extraTotal)}</b> carton difference</span><i />
          <span><b>{estimatedWeight > 0 ? '+' : ''}{fmt(estimatedWeight)}</b> estimated kg</span>
        </div>
        <button type="button" className="act-clear" onClick={clearSelection}>Clear</button>
        <button type="button" className="act-go" onClick={completeCheck}>Confirm &amp; Move to Shipment <ArrowRight size={16} /></button>
      </div>}

      {alertNo > 0 && <CornerAlert
        key={alertNo}
        title="Checked By is missing"
        message="Select who checked before moving to Shipment."
        action="Select person"
        onAction={() => {
          const field = ref.current.querySelector('.check-by')
          field.scrollIntoView({ behavior: 'smooth', block: 'center' })
          field.querySelector('.prepared-trigger').click()
        }}
        onClose={() => setAlertNo(0)}
      />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Main page: invoice report                                           */
/* ------------------------------------------------------------------ */
export default function DispatchWidget({ onView, invoices, setInvoices, customers, customerNames, filters, locations, selectionVersion, locationFilter, onChangeCustomer, initialDispatches }) {
  const [sel, setSel] = useState({})            // { "INV:item": qty }
  const [open, setOpen] = useState(() => ({ [invoices[0]?.id]: true }))
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState(() => filters.dispatchStatus === 'dispatched' || filters.dispatchStatus === 'all' ? 'all' : filters.dispatchStatus === 'partial' ? 'partial' : 'pending')
  const [showForm, setShowForm] = useState(false)
  const [dispatches, setDispatches] = useState(initialDispatches)
  const [view, setView] = useState('dispatch')   // dispatch | check | shipment
  useEffect(() => { onView?.(view) }, [view, onView])
  const [shipSeq, setShipSeq] = useState(12)
  const [gw, setGw] = useState({})              // gross weight overrides { key: value }
  const [dq, setDq] = useState({})              // dispatch-page quantities { key: qty }, start at the billed balance
  const [extraQty, setExtraQty] = useState({})
  const [seq, setSeq] = useState(20)
  const [done, setDone] = useState(null)

  const root = useRef(null)
  const listRef = useRef(null)
  const barRef = useRef(null)
  const previousSelection = useRef(selectionVersion)
  const customerKey = customers.join('\u0000')
  const customerDisplayName = (id) => customerNames[id] || id
  const singleCustomer = customers.length === 1
  const selectedCustomerLabel = singleCustomer ? customerDisplayName(customers[0]) : `${customers.length} customers`
  const selectedCustomerDetail = singleCustomer ? customers[0] : 'Multiple customers selected'

  // ---------- derived ----------
  const customerInvoices = useMemo(() => invoices.filter((inv) => customers.includes(inv.customer) && locations.includes(inv.delivery)), [invoices, customers, locations])
  const customerDispatches = useMemo(() => customers.length > 0
    ? dispatches.map((dispatch) => ({ ...dispatch, rows: dispatch.rows.filter((row) => customers.includes(row.customer) && locations.includes(row.delivery)) }))
      .filter((dispatch) => dispatch.rows.length > 0)
    : dispatches, [dispatches, customers, locations])

  const awaitingCheck = customerDispatches.reduce((sum, d) => sum + d.rows.filter((r) => !r.shipped && !r.checked).length, 0)
  const shipmentDispatches = useMemo(() => customerDispatches
    .map((d) => ({ ...d, rows: d.rows.filter((r) => r.checked || r.shipped) }))
    .filter((d) => d.rows.length), [customerDispatches])
  const awaitingShipment = shipmentDispatches.reduce((sum, d) => sum + d.rows.filter((r) => !r.shipped).length, 0)
  const steps = [
    { id: 'dispatch', label: 'Dispatch', icon: Truck },
    { id: 'check', label: 'Check', icon: ListChecks, count: awaitingCheck },
    { id: 'shipment', label: 'Shipment', icon: PackageCheck, count: awaitingShipment },
  ]
  const stepIndex = steps.findIndex((step) => step.id === view)

  useEffect(() => {
    setSel({})
    setDq({})
    setExtraQty({})
    setGw({})
    setQuery('')
    setTab(filters.dispatchStatus === 'dispatched' || filters.dispatchStatus === 'all' ? 'all' : filters.dispatchStatus === 'partial' ? 'partial' : 'pending')
    setDone(null)
    if (previousSelection.current !== selectionVersion) {
      previousSelection.current = selectionVersion
      setView('dispatch')
    }
  }, [customers, locations, selectionVersion, filters])

  const filteredInvoices = useMemo(() => customerInvoices.filter((invoice) => matchesInvoiceFilters(invoice, filters)), [customerInvoices, filters])
  const hasFilters = hasActiveInvoiceFilters(filters)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return filteredInvoices.filter((inv) => {
      const bal = inv.items.reduce((s, i) => s + balanceOf(i), 0)
      const part = inv.items.some((i) => i.dispatched > 0) && bal > 0
      if (tab === 'pending' && bal === 0) return false
      if (tab === 'partial' && !part) return false
      if (!q) return true
      return [inv.id, inv.customer, customerNames[inv.customer] || '', inv.transport, inv.delivery].some((s) => s.toLowerCase().includes(q))
    })
  }, [filteredInvoices, query, tab, customerNames])

  const lines = useMemo(() => {
    const out = []
    filteredInvoices.forEach((inv) => inv.items.forEach((it) => {
      const q = sel[key(inv, it)]
      if (q > 0) out.push({ inv, it, qty: q, weight: r1(q * it.wpb) })
    }))
    return out
  }, [filteredInvoices, sel])

  const totals = useMemo(() => ({
    cartons: lines.reduce((s, l) => s + l.qty, 0),
    weight: r1(lines.reduce((s, l) => s + l.weight, 0)),
    invoices: new Set(lines.map((l) => l.inv.id)).size,
  }), [lines])

  // one row per selected invoice item for the dispatch form (allows partial quantities)
  const formRows = useMemo(() => lines.map((l) => ({
    k: key(l.inv, l.it), inv: l.inv, it: l.it,
    invId: l.inv.id, customer: l.inv.customer, packLoc: l.inv.packLoc,
    product: l.it.product, variant: l.it.variant, flavour: l.it.flavour,
    billed: l.it.boxes, balance: balanceOf(l.it), wpc: l.it.wpb,
    dispatched: dq[key(l.inv, l.it)] || 0, extra: extraQty[key(l.inv, l.it)] || 0,
    weight: r1(((dq[key(l.inv, l.it)] || 0) + (extraQty[key(l.inv, l.it)] || 0)) * l.it.wpb),
    transport: l.inv.transport, delivery: l.inv.delivery,
    gross: gw[key(l.inv, l.it)] !== undefined ? gw[key(l.inv, l.it)] : r1(((dq[key(l.inv, l.it)] || 0) + (extraQty[key(l.inv, l.it)] || 0)) * l.it.wpb),
  })), [lines, gw, dq, extraQty])

  const kpi = useMemo(() => ({
    pending: filteredInvoices.filter((i) => i.items.some((x) => balanceOf(x) > 0)).length,
    cartons: filteredInvoices.reduce((s, i) => s + i.items.reduce((a, x) => a + balanceOf(x), 0), 0),
  }), [filteredInvoices])

  // ---------- animations ----------
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.dw-header, .dw-kpi', { y: -16, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power3.out' })
    }, root)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.inv-card', { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' })
    }, listRef)
    return () => ctx.revert()
  }, [tab, query, customerKey, locations, selectionVersion, filters])

  const hasSel = lines.length > 0
  useEffect(() => {
    if (!barRef.current) return
    if (hasSel) gsap.fromTo(barRef.current, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' })
  }, [hasSel])

  // ---------- actions ----------
  const setQty = (inv, it, q) => setSel((s) => {
    const n = { ...s }
    if (q > 0) n[key(inv, it)] = q; else delete n[key(inv, it)]
    return n
  })
  const toggleItem = (inv, it) => setQty(inv, it, sel[key(inv, it)] ? 0 : balanceOf(it))

  const invState = (inv) => {
    const avail = inv.items.filter((i) => balanceOf(i) > 0)
    const picked = avail.filter((i) => sel[key(inv, i)] > 0)
    if (!picked.length) return 'none'
    return picked.length === avail.length && picked.every((i) => sel[key(inv, i)] === balanceOf(i)) ? 'all' : 'some'
  }

  const toggleInvoice = (inv) => {
    const st = invState(inv)
    setSel((s) => {
      const n = { ...s }
      inv.items.forEach((i) => {
        if (balanceOf(i) <= 0) return
        if (st === 'all') delete n[key(inv, i)]; else n[key(inv, i)] = balanceOf(i)
      })
      return n
    })
    setOpen((o) => ({ ...o, [inv.id]: true }))
  }

  const selectAllVisible = () => setSel((s) => {
    const n = { ...s }
    visible.forEach((inv) => inv.items.forEach((i) => { if (balanceOf(i) > 0) n[key(inv, i)] = balanceOf(i) }))
    return n
  })



  const submitDispatch = (head) => {
    const payload = {
      dispatchNo: `DSP-${seq}`, ...head,
      items: formRows.filter((r) => r.dispatched + r.extra > 0).map((r) => ({
        invoice: r.invId, product: r.product, customer: r.customer, packingLocation: r.packLoc, ctnsBilled: r.billed,
        weightPerCtn: r.wpc, ctnsDispatched: r.dispatched + r.extra, billedCtnsDispatched: r.dispatched, extraCtnsDispatched: r.extra, totalWeight: r.weight,
        transport: r.transport, deliveryLocation: r.delivery, grossWeight: Number(r.gross) || 0,
      })),
    }
    console.log('DISPATCH PAYLOAD', payload)
    setInvoices((prev) => prev.map((inv) => ({
      ...inv,
      items: inv.items.map((it) => ({ ...it, dispatched: it.dispatched + (dq[key(inv, it)] || 0), extraDispatched: (it.extraDispatched || 0) + (extraQty[key(inv, it)] || 0) })),
    })))
    const per = new Map()
    formRows.filter((r) => r.dispatched + r.extra > 0).forEach((r) => {
      const g = per.get(r.invId) || { invId: r.invId, customer: r.customer, qty: 0, extra: 0, partial: false }
      g.qty += r.dispatched + r.extra; g.extra += r.extra; g.partial = g.partial || r.dispatched < r.balance
      per.set(r.invId, g)
    })
    const rowsByInv = new Map()
    formRows.filter((r) => r.dispatched + r.extra > 0).forEach((r) => {
      const g = rowsByInv.get(r.invId) || { id: `${payload.dispatchNo}:${r.invId}`, invId: r.invId, pickupLocation: r.inv.pickupLocation, customer: r.customer, packLoc: r.packLoc, ctns: 0, extraCtns: 0, items: [], weight: 0, gross: 0, transport: r.transport, delivery: r.delivery, lr: '', shipped: false, shippedOn: '' }
      g.items.push({ id: r.it.id, billed: r.dispatched, extra: r.extra }); g.ctns += r.dispatched + r.extra; g.extraCtns += r.extra; g.weight = r1(g.weight + r.weight); g.gross = r1(g.gross + (Number(r.gross) || 0))
      rowsByInv.set(r.invId, g)
    })
    setDispatches((d) => [{ no: payload.dispatchNo, date: head.date.split('-').reverse().join('-'), shift: head.shift, preparedBy: head.preparedBy, status: head.status, rows: [...rowsByInv.values()] }, ...d])
    setDone({
      id: Date.now(), no: payload.dispatchNo, date: head.date.split('-').reverse().join('-'), shift: head.shift,
      preparedBy: head.preparedBy, status: head.status, cartons: head.totalCtn, weight: head.totalWt, items: [...per.values()],
    })
    setSeq((n) => n + 1)
    setSel({})
    setDq({})
    setExtraQty({})
    setGw({})
    setShowForm(false)
    setView('check')
  }

  if (showForm) {
    return (
      <div className="dw">
        <DispatchForm
          nameOf={customerDisplayName} rows={formRows} dispatchNo={`DSP-${seq}`}
          onQty={(r, v) => setDq((m) => ({ ...m, [r.k]: v }))}
          onExtra={(r, v) => setExtraQty((m) => ({ ...m, [r.k]: v }))}
          onRemove={(r) => { setQty(r.inv, r.it, 0); setDq((m) => { const n = { ...m }; delete n[r.k]; return n }); setExtraQty((m) => { const n = { ...m }; delete n[r.k]; return n }); setGw((m) => { const n = { ...m }; delete n[r.k]; return n }); if (formRows.length <= 1) setShowForm(false) }}
          onGross={(r, v) => setGw((m) => ({ ...m, [r.k]: v === '' ? '' : Number(v) }))}
          onClose={() => setShowForm(false)}
          onSubmit={submitDispatch}
        />
      </div>
    )
  }

  return (
    <div className="dw" ref={root}>
      <div className="dw-topbar">
      <nav className="dw-switch" aria-label="Dispatch process">
        {steps.map(({ id, label, icon: Icon, count }, index) => (
          <Fragment key={id}>
            {index > 0 && <ChevronRight size={16} className="dw-switch__next" aria-hidden="true" />}
            <button type="button" className={view === id ? 'on' : index < stepIndex ? 'past' : ''} aria-current={view === id ? 'step' : undefined} onClick={() => setView(id)}>
              <span className="dw-switch__no">{index < stepIndex ? <Check size={13} /> : index + 1}</span>
              <Icon size={16} /> {label} {count !== undefined && <em>{count}</em>}
            </button>
          </Fragment>
        ))}
      </nav>
      <div className="dw-customer">
        <div><span>{singleCustomer ? 'Customer' : 'Customers'}</span><b>{selectedCustomerLabel}</b><small>{selectedCustomerDetail}</small></div>
        {locationFilter}
        <button type="button" onClick={onChangeCustomer}>All customers</button>
      </div>
      </div>

      {view === 'shipment' ? (
        <ShipmentView
          nameOf={customerDisplayName}
          key={`${customerKey}:${locations.join(',')}`}
          dispatches={shipmentDispatches}
          awaitingCheck={awaitingCheck}
          onCheck={() => setView('check')}
          onLr={(no, id, v) => setDispatches((ds) => ds.map((d) => (d.no === no ? { ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, lr: v } : r)) } : d)))}
          onShip={(rows) => {
            const ids = new Set(rows.map((r) => r.id))
            const on = today().split('-').reverse().join('-')
            setDispatches((ds) => ds.map((d) => ({ ...d, rows: d.rows.map((r) => (ids.has(r.id) ? { ...r, shipped: true, shippedOn: on } : r)) })))
            setDone({
              id: Date.now(), no: `SHP-${shipSeq}`, title: 'Shipment confirmed', status: 'Shipped', date: on,
              cartons: rows.reduce((s, r) => s + r.ctns, 0), weight: r1(rows.reduce((s, r) => s + r.weight, 0)),
              items: rows.map((r) => ({ invId: r.invId, customer: r.customer, qty: r.ctns, partial: false })),
              meta: [['date', 'Date', on], ['truck', 'Dispatches', new Set(rows.map((r) => r.id.split(':')[0])).size], ['user', 'LR entered', rows.length]],
            })
            setShipSeq((n) => n + 1)
          }}
        />
      ) : view === 'check' ? (
        <DispatchCheckView
          nameOf={customerDisplayName}
          invoices={invoices}
          paymentOf={(invId) => invoices.find((i) => i.id === invId)?.paid}
          transactionOf={(invId) => invoices.find((i) => i.id === invId)?.transaction}
          unitOf={(invId) => invoices.find((i) => i.id === invId)?.unit}
          key={`check:${customerKey}:${locations.join(',')}`}
          dispatches={customerDispatches}
          onShipment={() => setView('shipment')}
          onComplete={(changes, checkedBy) => {
            // take reductions from extra cartons first, then from billed ones
            const returned = new Map()
            changes.forEach(({ row, qty }) => {
              let left = Math.max(0, -qty)
              for (const field of ['extra', 'billed']) {
                for (const item of [...(row.items || [])].reverse()) {
                  const take = Math.min(left, item[field])
                  if (!take) continue
                  left -= take
                  const id = `${row.invId}:${item.id}`
                  const back = returned.get(id) || { extra: 0, billed: 0 }
                  returned.set(id, { ...back, [field]: back[field] + take })
                }
              }
            })
            if (returned.size) setInvoices((prev) => prev.map((inv) => ({
              ...inv,
              items: inv.items.map((it) => {
                const back = returned.get(key(inv, it))
                return back ? { ...it, dispatched: it.dispatched - back.billed, extraDispatched: (it.extraDispatched || 0) - back.extra } : it
              }),
            })))
            const checkedOn = today().split('-').reverse().join('-')
            const additions = new Map(changes.map(({ row, qty }) => [row.id, qty]))
            const weight = r1(changes.reduce((sum, { row, qty }) => sum + (qty * (row.ctns ? row.weight / row.ctns : 0)), 0))
            setDispatches((current) => current.map((dispatch) => ({
              ...dispatch,
              rows: dispatch.rows.map((row) => {
                const qty = additions.get(row.id)
                if (qty === undefined) return row
                const weightPerCtn = row.ctns ? row.weight / row.ctns : 0
                return {
                  ...row,
                  checked: true,
                  checkedBy,
                  checkedOn,
                  ctns: row.ctns + qty,
                  extraCtns: Math.max(0, (row.extraCtns || 0) + qty),
                  weight: r1(row.weight + (qty * weightPerCtn)),
                  gross: r1(row.gross + (qty * weightPerCtn)),
                }
              }),
            })))
            setDone({
              id: Date.now(), no: 'Dispatch check', title: 'Check completed', status: 'Checked', date: checkedOn,
              cartons: changes.reduce((sum, { row, qty }) => sum + row.ctns + qty, 0),
              weight: r1(weight + changes.reduce((sum, { row }) => sum + row.weight, 0)),
              items: changes.map(({ row, qty }) => ({ invId: row.invId, customer: row.customer, qty: row.ctns + qty, extra: qty, partial: false })),
              meta: [['date', 'Checked on', checkedOn], ['truck', 'Dispatches', new Set(changes.map(({ row }) => row.d.no)).size], ['user', 'Checked by', checkedBy]],
            })
            setView('shipment')
          }}
        />
      ) : (
      <>
      <header className="dw-header">
        <div className="dw-brand">
          <div className="dw-logo"><Truck size={22} /></div>
          <div>
            <h1>Invoices ready for dispatch</h1>
            <p>Tick invoices or items, then click Dispatch</p>
          </div>
        </div>
        <div className="dw-kpis">
          <div className="dw-kpi blue"><FileText size={18} /><div><b>{kpi.pending}</b><span>Invoices pending</span></div></div>
          <div className="dw-kpi orange"><Boxes size={18} /><div><b>{kpi.cartons}</b><span>Cartons to dispatch</span></div></div>
          <div className="dw-kpi green"><PackageCheck size={18} /><div><b>{totals.cartons}</b><span>Selected now</span></div></div>
        </div>
      </header>

      <section className="dw-main">
        <div className="dw-toolbar">
          <div className="dw-search">
            <Search size={16} />
            <input placeholder="Search invoice, customer, transport…" value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="clear"><X size={14} /></button>}
          </div>
          <div className="dw-tabs">
            {[['pending', 'Pending'], ['partial', 'Partially dispatched'], ['all', 'All']].map(([k, l]) => (
              <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <div className="dw-bulk">
            <button type="button" className="ghost" onClick={selectAllVisible}><ListChecks size={15} /> Select all shown</button>
            <button type="button" className="ghost" onClick={() => setSel({})} disabled={!hasSel}><RotateCcw size={15} /> Clear</button>
          </div>
        </div>

        {hasFilters && <div className="invoice-active-filters">
          <ListFilter size={16} /><b>Applied filters</b>
          {Object.entries(filters).filter(([field, value]) => value && (field !== 'dispatchStatus' || value !== DEFAULT_DISPATCH_STATUS)).map(([field, value]) => (
            <span key={field}>{({ shift: 'Shift', customer: 'Customer', transaction: 'Transaction', unit: 'Unit', pickupLocation: 'Pickup', dispatchStatus: 'Dispatch status' })[field]}: {field === 'customer' ? customerDisplayName(value) : field === 'dispatchStatus' ? DISPATCH_STATUS_LABELS[value] : value}</span>
          ))}
          <button type="button" onClick={onChangeCustomer}>Edit filters</button>
        </div>}
        <div className="dw-list" ref={listRef}>
          {visible.length === 0 && (hasFilters
            ? <div className="invoice-filter-empty"><Search size={22} /><h3>No matching invoices</h3><p>Try another search, invoice status or filter combination.</p><div><button type="button" onClick={() => { setQuery(''); setTab('all') }}>Clear search and show all statuses</button><button type="button" onClick={onChangeCustomer}>Edit filters</button></div></div>
            : <EmptyState query={query.trim()} tab={tab} onClear={() => setQuery('')} onTab={setTab} />)}
          {visible.map((inv) => {
            const st = invState(inv)
            const bal = inv.items.reduce((s, i) => s + balanceOf(i), 0)
            const wt = inv.items.reduce((s, i) => s + balanceOf(i) * i.wpb, 0)
            const isOpen = !!open[inv.id]
            return (
              <article key={inv.id} className={`inv-card ${st !== 'none' ? 'picked' : ''} ${bal === 0 ? 'done' : ''}`}>
                <div className="inv-head" onClick={() => setOpen((o) => ({ ...o, [inv.id]: !isOpen }))}>
                  <button
                    type="button" disabled={bal === 0} className={`chk ${st}`} aria-label="select invoice"
                    onClick={(e) => { e.stopPropagation(); toggleInvoice(inv) }}
                  >
                    {st === 'all' && <Check size={14} />}{st === 'some' && <Minus size={14} />}
                  </button>
                  <div className="inv-cust"><b>{customerDisplayName(inv.customer)}</b><span>{inv.customer} · <MapPin size={12} /> {inv.delivery}</span></div>
                  <div className="inv-id"><b>{inv.id}</b><span><CalendarDays size={12} /> {inv.date}</span></div>
                  <div className="inv-money"><b>{money(inv.grand)}</b><span>{inv.paymentTerms}</span></div>
                  <div className="inv-tags">
                    {inv.packLoc && <span className="tag loc" title="Packing location">{inv.packLoc}</span>}
                    <PaymentTag code={inv.paid} />
                    <span className="tag trans"><Truck size={12} /> {inv.transport.replace('Transport ID - ', 'T-')}</span>
                  </div>
                  <div className="inv-bal">
                    {bal === 0 ? <span className="tag paid">Dispatched</span> : <><b>{bal}</b><span>ctns · {fmt(wt)} kg</span></>}
                  </div>
                  <ChevronDown size={18} className={`caret ${isOpen ? 'up' : ''}`} />
                </div>

                {isOpen && (
                  <div className="inv-items">
                    <div className="items-th"><span /><span>Product</span><span>Boxes</span><span>Sent</span><span>Balance</span><span>Wt/box</span><span>Rate/kg</span><span>Balance wt</span><span>Status</span></div>
                    {inv.items.map((it) => {
                      const b = balanceOf(it)
                      const q = sel[key(inv, it)] || 0
                      return (
                        <div key={it.id} className={`item-row ${q > 0 ? 'on' : ''} ${b === 0 ? 'off' : ''}`} onClick={() => b > 0 && toggleItem(inv, it)}>
                          <button type="button" disabled={b === 0} className={`chk ${q > 0 ? 'all' : 'none'}`} aria-label="select item">{q > 0 && <Check size={14} />}</button>
                          <span className="nm">
                            {it.product}
                            <span className="chips">
                              <i>{it.variant}</i><i>{it.size}</i><i>{it.brand}</i><i>{it.flavour}</i><i className="src">{it.source}</i>
                            </span>
                          </span>
                          <span>{it.boxes}</span>
                          <span>{it.dispatched}{it.extraDispatched > 0 && <small className="extra-detail">+{it.extraDispatched} extra</small>}</span>
                          <span className="bal">{b}</span>
                          <span>{it.wpb} kg</span>
                          <span>₹{it.rate}</span>
                          <span className={q > 0 ? 'wt' : ''}>{b > 0 ? `${fmt(b * it.wpb)} kg` : '—'}</span>
                          <span className="stc">{(() => { const [label, cls] = itemStatus(it); return <em className={`st ${cls}`}><i />{label}</em> })()}</span>
                        </div>
                      )
                    })}
                    <div className="inv-foot">
                      <span><IndianRupee size={12} /> Subtotal <b>{money(inv.subtotal)}</b></span>
                      <span><Tag size={12} /> Discount <b>{money(inv.discount)}</b></span>
                      <span>GST <b>{money(inv.gst)}</b></span>
                      <span>Grand total <b>{money(inv.grand)}</b></span>
                      <span>Received <b>{money(inv.received)}</b></span>
                      <span>Status <b>{inv.status}</b></span>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {/* sticky action bar – appears once something is ticked */}
      {hasSel && (
        <div className="actbar" ref={barRef}>
          <div className="act-stats">
            <span><b><AnimatedNumber value={totals.invoices} /></b> invoice{totals.invoices === 1 ? '' : 's'}</span>
            <i />
            <span><b><AnimatedNumber value={totals.cartons} /></b> cartons</span>
            <i />
            <span><b><AnimatedNumber value={totals.weight} decimals={1} /></b> kg</span>
          </div>
          {totals.weight > VEHICLE_CAPACITY_KG && (
            <div className="note"><AlertTriangle size={14} /> Over {fmt(VEHICLE_CAPACITY_KG)} kg vehicle capacity</div>
          )}
          <button type="button" className="act-clear" onClick={() => setSel({})}>Clear</button>
          <button type="button" className="act-go" onClick={() => { setDq(Object.fromEntries(lines.map((l) => [key(l.inv, l.it), l.qty]))); setExtraQty({}); setGw({}); setShowForm(true) }}>Dispatch <ArrowRight size={16} /></button>
        </div>
      )}
      </>
      )}

      {done && <DispatchToast key={done.id} data={done} nameOf={customerDisplayName} onClose={() => setDone(null)} />}
    </div>
  )
}
 

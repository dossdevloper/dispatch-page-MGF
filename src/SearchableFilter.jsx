import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, FileText, Search, X } from 'lucide-react'

export default function SearchableFilter({ filterKey, label, options, value, onChange, icon: Icon = FileText, defaultValue = '' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [placement, setPlacement] = useState({ above: false, right: false, maxHeight: 320 })
  const wrap = useRef(null)
  const trigger = useRef(null)
  const searchInput = useRef(null)
  const list = useRef(null)
  const active = value !== defaultValue
  const selected = options.find((option) => option.id === value)
  const search = query.trim().toLowerCase()
  const results = options.filter((option) =>
    `${option.name} ${option.detail || ''} ${option.id}`.toLowerCase().includes(search),
  )

  useEffect(() => {
    if (!open) return
    searchInput.current?.focus({ preventScroll: true })
    const closeOutside = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [open])

  useEffect(() => {
    const container = list.current
    const option = document.getElementById(`${filterKey}-filter-option-${activeIndex}`)
    if (!open || !container || !option) return
    if (option.offsetTop < container.scrollTop) container.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > container.scrollTop + container.clientHeight) {
      container.scrollTop = option.offsetTop + option.offsetHeight - container.clientHeight
    }
  }, [activeIndex, open, filterKey])

  function updatePlacement() {
    if (!trigger.current) return
    const rect = trigger.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom - 16
    const above = rect.top - 16
    const showAbove = below < 260 && above > below
    const panelWidth = Math.max(rect.width, Math.min(250, window.innerWidth - 48))
    const alignRight = rect.left + panelWidth > window.innerWidth - 12
    const maxHeight = Math.max(110, Math.min(320, showAbove ? above : below))
    setPlacement((current) => current.above === showAbove && current.right === alignRight && current.maxHeight === maxHeight
      ? current : { above: showAbove, right: alignRight, maxHeight })
  }

  const choose = (option) => {
    onChange(option.id)
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className="customer-filter-field">
      <span id={`${filterKey}-filter-label`}>{label}</span>
      <div className={`customer-filter ${open ? 'is-open' : ''} ${active ? 'has-value' : ''}`} ref={wrap} onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      }}>
        <button
          ref={trigger}
          type="button"
          className={`customer-filter__trigger ${open ? 'open' : ''} ${active ? 'active' : ''}`}
          aria-labelledby={`${filterKey}-filter-label ${filterKey}-filter-value`}
          aria-expanded={open}
          aria-controls={open ? `${filterKey}-filter-list` : undefined}
          onClick={() => {
            if (!open) { setQuery(''); setActiveIndex(0); updatePlacement() }
            setOpen((current) => !current)
          }}
        >
          <span id={`${filterKey}-filter-value`}>{selected ? `${selected.name}${selected.detail ? ` · ${selected.detail}` : ''}` : 'Select'}</span>
          <ChevronDown size={15} className={open ? 'up' : ''} aria-hidden="true" />
        </button>
        {active && <button type="button" className="customer-filter__reset" aria-label={`Reset ${label}`} title={`Reset ${label}`} onClick={() => { onChange(defaultValue); setOpen(false) }}><X size={13} /></button>}
        {open && <div className={`customer-filter__panel ${placement.above ? 'above' : ''} ${placement.right ? 'align-right' : ''}`} style={{ maxHeight: placement.maxHeight }}>
          <div className="customer-filter__search">
            <Search size={16} aria-hidden="true" />
            <input
              ref={searchInput}
              role="combobox"
              aria-label={`Search ${label.toLowerCase()}`}
              aria-expanded="true"
              aria-controls={`${filterKey}-filter-list`}
              aria-autocomplete="list"
              aria-activedescendant={results[activeIndex] ? `${filterKey}-filter-option-${activeIndex}` : undefined}
              placeholder={filterKey === 'customer' ? 'Search name or ID' : `Search ${label.toLowerCase()}`}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault()
                  setActiveIndex((index) => Math.max(0, Math.min(results.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))))
                } else if (event.key === 'Enter') {
                  event.preventDefault()
                  if (results[activeIndex]) choose(results[activeIndex])
                }
              }}
            />
          </div>
          <div className="customer-filter__caption">{label.toUpperCase()} <span>{results.length}</span></div>
          <div id={`${filterKey}-filter-list`} className="customer-filter__list" ref={list} role="listbox" aria-label={label}>
            {results.map((option, index) => <button
              key={option.id}
              id={`${filterKey}-filter-option-${index}`}
              type="button"
              role="option"
              aria-selected={value === option.id}
              tabIndex={-1}
              className={`customer-filter__option ${index === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
            >
              <span className="customer-filter__avatar"><Icon size={15} /></span>
              <span className="customer-filter__details"><b>{option.name}</b>{option.detail && <small>{option.detail}</small>}</span>
              {value === option.id && <Check size={16} className="customer-filter__check" />}
            </button>)}
          </div>
          {!results.length && <div className="customer-filter__empty" role="status">No matches found. Try another search.</div>}
        </div>}
      </div>
    </div>
  )
}
